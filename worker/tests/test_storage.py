"""R2: assinatura SigV4, envio com fallback para o Supabase e reconhecimento das URLs "nossas".

    python -m unittest worker.tests.test_storage -v
"""
import hashlib
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from worker import config, db as dbmod, pipeline, storage


class SigV4Test(unittest.TestCase):
    def test_vetor_oficial_da_aws(self):
        # Exemplo "GET Object" da documentação da AWS (Signature Version 4, payload em um bloco só).
        auth = storage.sign_v4(
            "GET", "/test.txt", "",
            {"host": "examplebucket.s3.amazonaws.com", "range": "bytes=0-9",
             "x-amz-content-sha256": storage.EMPTY_SHA256, "x-amz-date": "20130524T000000Z"},
            storage.EMPTY_SHA256, "AKIAIOSFODNN7EXAMPLE", "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
            "us-east-1", "20130524T000000Z")
        self.assertEqual(auth, "AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, "
                               "SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, "
                               "Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41")


class FakeResp:
    def __init__(self, status=200, headers=None, text=""):
        self.status_code, self.headers, self.text = status, headers or {}, text


class R2Test(unittest.TestCase):
    def setUp(self):
        self.r2 = storage.R2("acct", "KEY", "SECRET", "aquila-media", "https://media.aquilaoliveira.com/")
        self.calls = []

        def fake(method, url, headers=None, data=None, timeout=None):
            body = data.read() if hasattr(data, "read") else data
            self.calls.append((method, url, dict(headers or {}), body))
            return FakeResp(200, {"content-length": "3"})
        self.r2.s.request = fake

    def test_upload_assina_e_devolve_url_publica(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "thumb.mp4"
            f.write_bytes(b"abc")
            url = self.r2.upload(f, "projects/42/thumb 1.mp4", "video/mp4")
        self.assertEqual(url, "https://media.aquilaoliveira.com/projects/42/thumb%201.mp4")
        method, u, h, body = self.calls[0]
        self.assertEqual(method, "PUT")
        self.assertEqual(u, "https://acct.r2.cloudflarestorage.com/aquila-media/projects/42/thumb%201.mp4")
        self.assertEqual(body, b"abc")
        self.assertEqual(h["x-amz-content-sha256"], hashlib.sha256(b"abc").hexdigest())
        self.assertEqual(h["cache-control"], storage.CACHE_LONG)
        self.assertEqual(h["content-type"], "video/mp4")
        self.assertIn("Credential=KEY/", h["Authorization"])
        self.assertIn("/auto/s3/aws4_request", h["Authorization"])
        self.assertNotIn("host", h)

    def test_head(self):
        self.assertEqual(self.r2.head("a.jpg"), 3)
        self.r2.s.request = lambda *a, **k: FakeResp(404)
        self.assertIsNone(self.r2.head("nao-existe.jpg"))


class FallbackTest(unittest.TestCase):
    def _db(self, **r2vars):
        vals = {"R2_ACCOUNT_ID": None, "R2_ACCESS_KEY_ID": None, "R2_SECRET_ACCESS_KEY": None, **r2vars}
        with mock.patch.multiple(config, **vals):
            return dbmod.Supabase("https://x.supabase.co", "service")

    def test_sem_r2_usa_supabase(self):
        db = self._db()
        self.assertIsNone(db.r2)
        posted = {}
        db.s.post = lambda url, data=None, headers=None: posted.setdefault("url", url) and FakeResp(200, text="{}")
        db._check = lambda r: None
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "p.webp"
            f.write_bytes(b"x")
            url = db.upload(f, "projects/1/p.webp")
        self.assertIn("/storage/v1/object/media/projects/1/p.webp", posted["url"])
        self.assertEqual(url, "https://x.supabase.co/storage/v1/object/public/media/projects/1/p.webp")

    def test_com_r2_envia_para_o_r2(self):
        db = self._db(R2_ACCOUNT_ID="acct", R2_ACCESS_KEY_ID="k", R2_SECRET_ACCESS_KEY="s")
        self.assertIsNotNone(db.r2)
        db.r2.upload = lambda local, key, ctype=None: f"https://media.aquilaoliveira.com/{key}"
        self.assertEqual(db.upload(Path("x.mp4"), "projects/1/x.mp4"), "https://media.aquilaoliveira.com/projects/1/x.mp4")


class UrlNossaTest(unittest.TestCase):
    def test_is_auto(self):
        self.assertTrue(pipeline._is_auto(None))
        self.assertTrue(pipeline._is_auto("https://x.supabase.co/storage/v1/object/public/media/projects/1/poster.webp"))
        self.assertTrue(pipeline._is_auto("https://media.aquilaoliveira.com/projects/1/poster-1.webp"))
        # arquivos fixos do site (antes em public/media) e links de fora não são trocados
        self.assertFalse(pipeline._is_auto("https://media.aquilaoliveira.com/site/images/projetos/sesi-capa.webp"))
        self.assertFalse(pipeline._is_auto("https://media.aquilaoliveira.com/projetos/1/capa-abc.webp"))   # enviada pelo painel
        self.assertFalse(pipeline._is_auto("/media/images/projetos/sesi-capa.webp"))
        self.assertFalse(pipeline._is_auto("https://i.ytimg.com/vi/abc/maxresdefault.jpg"))
        self.assertFalse(pipeline._is_auto("https://media.aquilaoliveira.com.evil.example/projects/1.webp"))


if __name__ == "__main__":
    unittest.main()
