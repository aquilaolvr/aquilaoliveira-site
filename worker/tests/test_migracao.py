"""Script de migração para o R2 (scripts/migrate-media-r2.py) com Supabase e R2 simulados.

    python -m unittest worker.tests.test_migracao -v
"""
import contextlib
import importlib.util
import io
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from worker import config

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("migrate_media_r2", ROOT / "scripts" / "migrate-media-r2.py")
mig = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mig)

SB = "https://x.supabase.co"


class FakeR2:
    bucket = "aquila-media"

    def __init__(self, existing=None):
        self.objs = dict(existing or {})
        self.puts = []

    def head(self, key):
        return self.objs.get(key)

    def upload(self, local, key, ctype=None):
        self.puts.append(key)
        self.objs[key] = Path(local).stat().st_size
        return f"https://media.aquilaoliveira.com/{key}"


class FakeDB:
    def __init__(self):
        self.rows = {
            "projects": [{"id": 1, "slug": "sesi", "cover_url": "/media/images/a.webp", "clip_v_mp4_url": f"{SB}/storage/v1/object/public/media/projects/1/v.mp4",
                          "stills": ["/media/images/b.webp", "https://i.ytimg.com/x.jpg"], "video_url": "https://youtu.be/x", "results": {"views": 3}},
                         {"id": 2, "slug": "sem-arquivo", "cover_url": "/media/images/nao-existe.webp", "stills": []}],
            "fotos": [{"id": "f1", "url": f"{SB}/storage/v1/object/public/media/galeria/foto-1.webp", "legenda": "/media/não"}],
            "marcas": [],
        }
        self.updates = []

    def select(self, table):
        return self.rows[table]

    def update(self, table, patch, **f):
        self.updates.append((table, f["id"], patch))


class MigracaoTest(unittest.TestCase):
    def _run(self, executar, r2):
        fdb = FakeDB()
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        with mock.patch.multiple(config, SUPABASE_URL=SB, SUPABASE_KEY="k", BUCKET="media",
                                 MEDIA_PUBLIC_URL="https://media.aquilaoliveira.com"), \
             mock.patch.object(mig, "R2", lambda: r2), mock.patch.object(mig, "r2_configured", lambda: True), \
             mock.patch("worker.db.Supabase", lambda: fdb), mock.patch.object(mig, "ROOT", Path(tmp.name)):
            m = mig.Migracao(executar)
            m._list_bucket = lambda prefix="": [("projects/1/v.mp4", 10), ("galeria/foto-1.webp", 5)]
            m.no_r2 |= {"site/images/a.webp", "site/images/b.webp"}
            with contextlib.redirect_stdout(io.StringIO()):
                m.copy_bucket()
                changes = m.rewrite_db()
        return m, fdb, changes

    def test_simulacao_nao_envia_nem_altera(self):
        r2 = FakeR2()
        m, fdb, changes = self._run(False, r2)
        self.assertEqual(r2.puts, [])
        self.assertEqual(fdb.updates, [])
        self.assertEqual(m.stats["enviados"], 2)
        self.assertEqual(len(changes), 2)   # projeto 1 e a foto; projeto 2 não tem arquivo no R2

    def test_troca_urls_sem_mexer_no_resto(self):
        r2 = FakeR2({"projects/1/v.mp4": 10, "galeria/foto-1.webp": 5})   # já copiados: pula
        m, fdb, changes = self._run(True, r2)
        self.assertEqual(r2.puts, [])
        self.assertEqual(m.stats["pulados"], 2)
        by = {(t, i): p for t, i, p in fdb.updates}
        self.assertEqual(by[("projects", 1)], {
            "cover_url": "https://media.aquilaoliveira.com/site/images/a.webp",
            "clip_v_mp4_url": "https://media.aquilaoliveira.com/projects/1/v.mp4",
            "stills": ["https://media.aquilaoliveira.com/site/images/b.webp", "https://i.ytimg.com/x.jpg"],
        })
        self.assertEqual(by[("fotos", "f1")], {"url": "https://media.aquilaoliveira.com/galeria/foto-1.webp"})
        self.assertNotIn(("projects", 2), by)


if __name__ == "__main__":
    unittest.main()
