"""Teste do fluxo completo do worker com banco e Frame.io simulados (sem rede externa).

    WORKER_TEST_VIDEO=caminho/video.mp4 python -m unittest worker.tests.test_pipeline -v
Sem WORKER_TEST_VIDEO, gera um vídeo de teste com o próprio FFmpeg.
"""
import functools
import http.server
import itertools
import os
import shutil
import subprocess
import tempfile
import threading
import unittest
from pathlib import Path

from worker import config, pipeline
from worker.frameio import Frameio, FrameioError


def _dims(path) -> tuple[int, int]:
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                          "-of", "csv=p=0", str(path)], capture_output=True, text=True).stdout.strip()
    w, h = out.split(",")[:2]
    return int(w), int(h)


class FakeDB:
    """Imita o pedaço da API do Supabase que o worker usa."""

    def __init__(self):
        self.t = {"projects": [], "jobs": [], "job_logs": [], "frameio_auth": []}
        self.uploads = {}
        self.files = {}   # destino → (largura, altura) do arquivo enviado
        self.ids = itertools.count(1)

    def select(self, table, **f):
        return [r for r in self.t[table] if all(str(r.get(k)) == str(v) for k, v in f.items())]

    def get(self, table, **f):
        rows = self.select(table, **f)
        return rows[0] if rows else None

    def insert(self, table, row, ignore_duplicates_on=None):
        if ignore_duplicates_on and any(r.get(ignore_duplicates_on) == row.get(ignore_duplicates_on) for r in self.t[table]):
            return None
        row = {"id": f"p{next(self.ids)}" if table == "projects" else next(self.ids), **row}
        self.t[table].append(row)
        return row

    def update(self, table, patch, **f):
        rows = self.select(table, **f)
        for r in rows:
            r.update(patch)
        return rows

    def rpc(self, fn, args=None):
        if fn == "requeue_stale_jobs":
            return 0
        if fn == "claim_job":
            for j in self.t["jobs"]:
                if j["status"] == "pendente":
                    j["status"] = "rodando"
                    j["attempts"] += 1
                    return [j]
            return []
        if fn == "enqueue_frameio_file":
            fid = args["p_file_id"]
            if self.get("projects", frameio_file_id=fid) or any(j["kind"] == "ingest" and j.get("frameio_file_id") == fid and j["status"] != "falhou" for j in self.t["jobs"]):
                return False
            self.t["jobs"].append({"id": next(self.ids), "kind": "ingest", "status": "pendente", "attempts": 0,
                                   "frameio_file_id": fid, "project_id": None, "payload": {"account_id": args["p_account_id"]}})
            return True
        raise KeyError(fn)

    def upload(self, local, dest, content_type=None):
        self.uploads[dest] = Path(local).stat().st_size
        self.files[dest] = _dims(local)
        return f"https://storage.test/{dest}"

    def logs(self):
        return [f"{l['level']}:{l['step']}: {l['message']}" for l in self.t["job_logs"]]


class FakeFrameio(Frameio):
    files: dict = {}

    def token(self):
        return "token"

    def get_file(self, account_id, file_id):
        if file_id not in self.files:
            raise FrameioError("Frame.io: não encontrado")
        return self.files[file_id]

    def get_folder(self, account_id, folder_id):
        return {"name": "Portfólio — novos"}


class PipelineTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dir = Path(tempfile.mkdtemp())
        video = os.environ.get("WORKER_TEST_VIDEO")
        if video:
            shutil.copy(video, cls.dir / "clip.mp4")
        else:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1920x1080:rate=25:duration=30",
                            "-f", "lavfi", "-i", "sine=duration=30", "-shortest", "-c:v", "libx264", "-c:a", "aac",
                            str(cls.dir / "clip.mp4")], check=True)
        # vídeos de exemplo: vertical nativo (1080×1920) e de celular (1920×1080 com rotação de 90° nos metadados)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1080x1920:rate=25:duration=12",
                        "-c:v", "libx264", "-preset", "ultrafast", str(cls.dir / "vertical.mp4")], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=1920x1080:rate=25:duration=12",
                        "-c:v", "libx264", "-preset", "ultrafast", str(cls.dir / "deitado.mp4")], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-display_rotation", "90", "-i", str(cls.dir / "deitado.mp4"),
                        "-c", "copy", str(cls.dir / "celular.mp4")], check=True)
        handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(cls.dir))
        handler.log_message = lambda *a: None
        cls.srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=cls.srv.serve_forever, daemon=True).start()
        cls.url = f"http://127.0.0.1:{cls.srv.server_address[1]}/clip.mp4"

    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown()
        shutil.rmtree(cls.dir, ignore_errors=True)

    def setUp(self):
        config.FRAMEIO_FOLDER_ID = "pasta-ok"
        config.FRAMEIO_ACCOUNT_ID = "acc"
        config.ANTHROPIC_API_KEY = None
        FakeFrameio.files = {
            "f-ok": {"id": "f-ok", "name": "Clipe Olodum v3.mp4", "parent_id": "pasta-ok", "media_type": "video/mp4",
                     "file_size": 1, "media_links": {"original": {"download_url": self.url}}},
            "f-fora": {"id": "f-fora", "name": "outra.mp4", "parent_id": "outra-pasta", "media_type": "video/mp4",
                       "media_links": {"original": {"download_url": self.url}}},
            "f-quebrado": {"id": "f-quebrado", "name": "quebrado.mp4", "parent_id": "pasta-ok", "media_type": "video/mp4",
                           "media_links": {"original": {"download_url": self.url.replace("clip.mp4", "nao-existe.mp4")}}},
            "f-processando": {"id": "f-processando", "name": "subindo.mp4", "parent_id": "pasta-ok", "media_type": "video/mp4",
                              "media_links": {}},
        }
        pipeline.Frameio = FakeFrameio
        self.db = FakeDB()

    def test_rascunho_completo_e_sem_duplicar(self):
        self.assertTrue(self.db.rpc("enqueue_frameio_file", {"p_file_id": "f-ok", "p_account_id": "acc", "p_event": "file.ready"}))
        self.assertFalse(self.db.rpc("enqueue_frameio_file", {"p_file_id": "f-ok", "p_account_id": "acc", "p_event": "file.ready"}))
        pipeline.process_queue(self.db)
        [p] = self.db.t["projects"]
        self.assertEqual(p["status"], "rascunho", self.db.logs())
        self.assertTrue(p["clip_mp4_url"].endswith(".mp4") and p["clip_webm_url"].endswith(".webm") and p["cover_url"].endswith(".webp"))
        self.assertEqual(p["frameio_folder_name"], "Portfólio — novos")
        self.assertGreater(p["duration_seconds"], 0)
        self.assertEqual(len(self.db.uploads), 4)  # mp4, webm, poster webp + jpg
        steps = {l["step"] for l in self.db.t["job_logs"]}
        self.assertTrue({"frameio", "download", "thumb", "upload", "rascunho"} <= steps, steps)
        # evento repetido depois de pronto: não cria nada novo
        self.assertFalse(self.db.rpc("enqueue_frameio_file", {"p_file_id": "f-ok", "p_account_id": "acc", "p_event": "file.ready"}))
        # gerar nova thumb: troca as URLs
        old = p["clip_mp4_url"]
        self.db.t["jobs"].append({"id": 999, "kind": "thumb", "status": "pendente", "attempts": 0, "project_id": p["id"],
                                  "frameio_file_id": "f-ok", "payload": {"account_id": "acc"}})
        import time; time.sleep(1.1)  # o nome do arquivo leva o horário em segundos
        pipeline.process_queue(self.db)
        self.assertNotEqual(self.db.get("projects", id=p["id"])["clip_mp4_url"], old)
        self.assertEqual(self.db.get("jobs", id=999)["status"], "concluido")

    def test_fora_da_pasta_e_ignorado(self):
        self.db.rpc("enqueue_frameio_file", {"p_file_id": "f-fora", "p_account_id": "acc", "p_event": "file.ready"})
        pipeline.process_queue(self.db)
        self.assertEqual(self.db.t["projects"], [])
        self.assertEqual(self.db.t["jobs"][0]["status"], "concluido")

    def test_erro_vira_falhou_visivel(self):
        self.db.rpc("enqueue_frameio_file", {"p_file_id": "f-quebrado", "p_account_id": "acc", "p_event": "file.ready"})
        pipeline.process_queue(self.db)
        [p] = self.db.t["projects"]
        self.assertEqual(p["status"], "falhou")
        self.assertIn("404", p["error"])
        self.assertEqual(self.db.t["jobs"][0]["status"], "falhou")
        self.assertTrue(any(l.startswith("error:erro") for l in self.db.logs()))

    # ---------- thumb a partir de link ----------
    def _link_job(self, project, url):
        self.db.t["jobs"].append({"id": next(self.db.ids), "kind": "link", "status": "pendente", "attempts": 0,
                                  "project_id": project["id"], "payload": {"url": url}})

    def test_link_direto_gera_thumb_e_rascunho(self):
        config.ALLOW_PRIVATE_LINKS = True
        p = self.db.insert("projects", {"status": "rascunho", "source": "manual", "title": "Novo", "results": {}, "cover_url": None})
        self._link_job(p, self.url)
        pipeline.process_queue(self.db)
        p = self.db.get("projects", id=p["id"])
        self.assertEqual(p["status"], "rascunho", self.db.logs())
        self.assertTrue(p["clip_mp4_url"] and p["clip_webm_url"] and p["cover_url"])
        self.assertEqual(p["video_url"], self.url)
        self.assertEqual(p["thumb_source_url"], self.url)

    def test_link_em_projeto_publicado_mantem_no_ar_e_capa(self):
        config.ALLOW_PRIVATE_LINKS = True
        p = self.db.insert("projects", {"status": "publicado", "source": "manual", "title": "Olodum",
                                        "cover_url": "/media/images/projetos/02-05.jpg", "results": {"views": 5}})
        self._link_job(p, self.url)
        pipeline.process_queue(self.db)
        p = self.db.get("projects", id=p["id"])
        self.assertEqual(p["status"], "publicado")
        self.assertEqual(p["cover_url"], "/media/images/projetos/02-05.jpg")
        self.assertTrue(p["clip_mp4_url"])
        self.assertEqual(p["results"]["views"], 5)

    def test_link_quebrado_falha_visivel(self):
        config.ALLOW_PRIVATE_LINKS = True
        p = self.db.insert("projects", {"status": "rascunho", "source": "manual", "results": {}})
        self._link_job(p, self.url.replace("clip.mp4", "nao-existe.mp4"))
        pipeline.process_queue(self.db)
        p = self.db.get("projects", id=p["id"])
        self.assertEqual(p["status"], "falhou")
        self.assertTrue(p["error"].startswith("[link]"))

    def test_link_interno_e_bloqueado(self):
        config.ALLOW_PRIVATE_LINKS = False
        p = self.db.insert("projects", {"status": "rascunho", "source": "manual", "results": {}})
        self._link_job(p, self.url)
        pipeline.process_queue(self.db)
        self.assertIn("endereço interno", self.db.get("projects", id=p["id"])["error"])

    def test_nova_thumb_de_projeto_por_link(self):
        config.ALLOW_PRIVATE_LINKS = True
        p = self.db.insert("projects", {"status": "publicado", "source": "manual", "results": {}, "video_url": self.url,
                                        "thumb_source_url": self.url, "clip_mp4_url": "velho.mp4"})
        self.db.t["jobs"].append({"id": next(self.db.ids), "kind": "thumb", "status": "pendente", "attempts": 0,
                                  "project_id": p["id"], "payload": {}})
        pipeline.process_queue(self.db)
        self.assertNotEqual(self.db.get("projects", id=p["id"])["clip_mp4_url"], "velho.mp4", self.db.logs())

    def test_redirecionamento_para_destino_bloqueado_e_recusado(self):
        """Um link 'público' que redireciona para um endereço proibido não é seguido."""
        from worker import links
        (self.dir / "pasta").mkdir(exist_ok=True)
        original = links._check_url
        def check(url):
            if url.rstrip("/").endswith("/pasta") and url.endswith("/"):
                raise links.LinkError("destino bloqueado")
            return url
        links._check_url = check
        try:
            with self.assertRaises(links.LinkError):
                links._request("GET", self.url.replace("clip.mp4", "pasta"), timeout=5)   # 301 → /pasta/
        finally:
            links._check_url = original

    # ---------- orientação: preservada, detectada, e a escolha manual vence ----------
    def _gerados(self, project_id):
        return {k.rsplit(".", 1)[1]: v for k, v in self.db.files.items() if k.startswith(f"projects/{project_id}/")}

    def _por_link(self, arquivo, **extra):
        config.ALLOW_PRIVATE_LINKS = True
        p = self.db.insert("projects", {"status": "rascunho", "source": "manual", "results": {}, "cover_url": None, **extra})
        self._link_job(p, self.url.replace("clip.mp4", arquivo))
        pipeline.process_queue(self.db)
        return self.db.get("projects", id=p["id"])

    def test_horizontal_continua_horizontal(self):
        p = self._por_link("clip.mp4")
        self.assertEqual((p["orientation"], p["video_width"], p["video_height"]), ("h", 1920, 1080), self.db.logs())
        self.assertEqual(set(self._gerados(p["id"]).values()), {(1920, 1080)})

    def test_vertical_sai_vertical_sem_recorte(self):
        p = self._por_link("vertical.mp4")
        self.assertEqual(p["status"], "rascunho", self.db.logs())
        self.assertEqual((p["orientation"], p["video_width"], p["video_height"]), ("v", 1080, 1920))
        g = self._gerados(p["id"])
        self.assertEqual(set(g), {"mp4", "webm", "jpg", "webp"})
        self.assertEqual(set(g.values()), {(1080, 1920)})   # thumb, WebM e capa: tudo em pé, nada cortado para 16:9

    def test_video_de_celular_com_rotacao_e_vertical(self):
        p = self._por_link("celular.mp4")
        self.assertEqual(p["orientation"], "v")
        self.assertEqual(set(self._gerados(p["id"]).values()), {(1080, 1920)})

    def test_escolha_manual_nao_e_sobrescrita(self):
        p = self._por_link("vertical.mp4", orientation="h", orientation_manual=True)
        self.assertEqual((p["orientation"], p["orientation_manual"]), ("h", True))
        self.assertEqual((p["video_width"], p["video_height"]), (1080, 1920))   # o tamanho real fica registrado
        self.assertEqual(set(self._gerados(p["id"]).values()), {(1080, 1920)})  # e o vídeo não é convertido
        self.assertTrue(any("escolhida no painel mantida" in l for l in self.db.logs()))

    def test_sem_migration_0028_grava_o_resto(self):
        original = self.db.update
        def update(table, patch, **f):
            if table == "projects" and any(k in patch for k in pipeline.ORIENTATION_COLS):
                raise RuntimeError("Supabase PATCH projects → 400: Could not find the 'orientation' column of 'projects'")
            return original(table, patch, **f)
        self.db.update = update
        p = self._por_link("vertical.mp4")
        self.assertEqual(p["status"], "rascunho", self.db.logs())
        self.assertTrue(p["clip_mp4_url"])
        self.assertNotIn("orientation", p)

    # ------------------------------------------------ Frame.io → vídeo completo no R2
    FIO_FILE = "0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0"

    def test_id_do_arquivo_nos_links_do_frameio(self):
        from worker import links
        f = self.FIO_FILE
        for url in (f"https://next.frame.io/project/11111111-2222-3333-4444-555555555555/view/{f}",
                    f"https://next.frame.io/project/11111111-2222-3333-4444-555555555555/66666666-7777-8888-9999-000000000000/view/{f}?tab=comments",
                    f"https://next.frame.io/share/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee/view/{f.upper()}",
                    f"https://app.frame.io/player/{f}",
                    f"https://app.frame.io/reviews/abc123/{f}"):
            self.assertTrue(links.is_frameio(url), url)
            self.assertEqual(links.frameio_file_id(url), f, url)
        self.assertFalse(links.is_frameio("https://vimeo.com/123"))
        self.assertFalse(links.is_frameio("https://notframe.io.example.com/x"))
        with self.assertRaises(links.LinkError):
            links.frameio_file_id("https://next.frame.io/project/11111111-2222-3333-4444-555555555555")

    def test_versao_web_do_video_completo(self):
        from worker import thumbs
        out = Path(tempfile.mkdtemp())
        try:
            v = thumbs.web_video(self.dir / "clip.mp4", out)
            self.assertEqual((v.width, v.height), (1920, 1080))
            info = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_name,profile",
                                   "-of", "csv=p=0", str(v.path)], capture_output=True, text=True).stdout
            self.assertIn("h264", info)
            self.assertIn("aac", info)
            head = v.path.read_bytes()[:4096]
            self.assertLess(head.find(b"moov"), head.find(b"mdat") if b"mdat" in head else 1 << 30,
                            "faststart: o índice (moov) precisa vir antes dos dados")
            vert = thumbs.web_video(self.dir / "vertical.mp4", out / "v")
            self.assertEqual((vert.width, vert.height), (1080, 1920))
        finally:
            shutil.rmtree(out, ignore_errors=True)

    def test_link_do_frameio_vira_video_completo_e_thumb(self):
        FakeFrameio.files[self.FIO_FILE] = {"id": self.FIO_FILE, "name": "Resenha GE ep 12 FINAL.mov", "parent_id": "outra",
                                            "media_type": "video/quicktime", "file_size": 1,
                                            "media_links": {"original": {"download_url": self.url}}}
        p = self.db.insert("projects", {"status": "publicado", "source": "manual", "title": "Resenha GE", "results": {},
                                        "cover_url": "https://example.com/capa-escolhida.jpg",
                                        "video_url": "https://www.youtube.com/watch?v=abcdefghijk"})
        link = f"https://next.frame.io/project/11111111-2222-3333-4444-555555555555/view/{self.FIO_FILE}"
        self._link_job(p, link)
        pipeline.process_queue(self.db)
        p = self.db.get("projects", id=p["id"])
        self.assertEqual(p["status"], "publicado", self.db.logs())          # continua no ar
        self.assertTrue(p["video_url"].startswith("https://storage.test/projects/"), p["video_url"])
        self.assertTrue(p["video_url"].endswith(".mp4"))
        self.assertEqual(p["thumb_source_url"], link)
        self.assertEqual(p["cover_url"], "https://example.com/capa-escolhida.jpg")  # capa escolhida à mão fica
        self.assertTrue(p["clip_mp4_url"])
        self.assertEqual(p["link_info"]["plataforma"], "Frame.io")
        self.assertTrue(any("versão para o site" in l for l in self.db.logs()), self.db.logs())
        # "Gerar nova thumb" depois: baixa de novo pelo Frame.io (não tenta o link de revisão como download comum)
        self.db.t["jobs"].append({"id": next(self.db.ids), "kind": "thumb", "status": "pendente", "attempts": 0,
                                  "project_id": p["id"], "payload": {}})
        pipeline.process_queue(self.db)
        self.assertEqual(self.db.t["jobs"][-1]["status"], "concluido", self.db.logs())

    def test_master_grande_usa_versao_em_alta_do_frameio(self):
        FakeFrameio.files[self.FIO_FILE] = {"id": self.FIO_FILE, "name": "master.mov", "parent_id": "x", "media_type": "video/quicktime",
                                            "file_size": 50 * 1024 ** 3,
                                            "media_links": {"original": {"download_url": self.url.replace("clip.mp4", "nao-existe.mp4")},
                                                            "high_quality": {"download_url": self.url}}}
        p = self.db.insert("projects", {"status": "rascunho", "source": "manual", "title": "X", "results": {}, "cover_url": None})
        self._link_job(p, f"https://next.frame.io/share/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee/view/{self.FIO_FILE}")
        pipeline.process_queue(self.db)
        p = self.db.get("projects", id=p["id"])
        self.assertEqual(p["status"], "rascunho", self.db.logs())
        self.assertTrue(any("versão em alta" in l for l in self.db.logs()))

    def test_arquivo_ainda_processando_volta_para_fila(self):
        self.db.rpc("enqueue_frameio_file", {"p_file_id": "f-processando", "p_account_id": "acc", "p_event": "file.ready"})
        pipeline.process_queue(self.db, max_jobs=1)
        self.assertEqual(self.db.t["jobs"][0]["status"], "pendente")
        self.assertEqual(self.db.t["projects"][0]["status"], "processando")


if __name__ == "__main__":
    unittest.main()
