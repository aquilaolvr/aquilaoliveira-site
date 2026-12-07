"""Importação do Instagram: só posts de projeto viram rascunho, carrossel vira capa + fotos, nada se repete."""
import unittest
from pathlib import Path
from unittest import mock

from worker import config, instagram
from worker.tests.test_pipeline import FakeDB

POSTS = [
    {"id": "1", "media_type": "CAROUSEL_ALBUM", "caption": "AFROPUNK 2026 — vídeos de palco ao vivo #portfolio #afropunk",
     "permalink": "https://www.instagram.com/p/AAA/", "timestamp": "2026-11-20T10:00:00+0000",
     "children": {"data": [{"media_type": "IMAGE", "media_url": f"https://scontent.cdninstagram.com/{n}.jpg"} for n in range(3)]}},
    {"id": "2", "media_type": "IMAGE", "caption": "bom dia, Salvador ☀️", "permalink": "https://www.instagram.com/p/BBB/",
     "media_url": "https://scontent.cdninstagram.com/x.jpg", "timestamp": "2026-11-21T10:00:00+0000"},
]


class InstagramTest(unittest.TestCase):
    def setUp(self):
        self.db = FakeDB()
        self.db.t["instagram_seen"] = []
        self.patches = [
            mock.patch.object(config, "INSTAGRAM_ACCESS_TOKEN", "token-de-teste"),
            mock.patch.object(config, "ANTHROPIC_API_KEY", None),
            mock.patch.object(config, "INSTAGRAM_PROJECT_TAG", "#portfolio"),
            mock.patch.object(instagram, "list_media", lambda limit: POSTS),
            mock.patch.object(instagram, "_download", lambda url, dest: (dest.write_bytes(b"jpg"), dest)[1]),
        ]
        for p in self.patches:
            p.start()

    def tearDown(self):
        for p in self.patches:
            p.stop()

    def test_carrossel_vira_rascunho_e_post_pessoal_fica_de_fora(self):
        self.assertEqual(instagram.poll_instagram(self.db), 1)
        [p] = self.db.t["projects"]
        self.assertEqual(p["status"], "rascunho")
        self.assertEqual(p["source"], "instagram")
        self.assertEqual(len(p["stills"]), 3)
        self.assertEqual(p["cover_url"], p["stills"][0])
        self.assertEqual(p["description"], "AFROPUNK 2026 — vídeos de palco ao vivo")
        self.assertEqual({s["media_id"]: s["is_project"] for s in self.db.t["instagram_seen"]}, {"1": True, "2": False})

    def test_segunda_rodada_nao_repete(self):
        instagram.poll_instagram(self.db)
        self.assertEqual(instagram.poll_instagram(self.db), 0)
        self.assertEqual(len(self.db.t["projects"]), 1)


class DownloadTest(unittest.TestCase):
    def test_recusa_host_fora_do_instagram(self):
        with self.assertRaises(instagram.InstagramError):
            instagram._download("https://evil.example.com/a.jpg", Path("/dev/null"))


if __name__ == "__main__":
    unittest.main()
