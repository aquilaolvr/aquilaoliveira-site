"""Fluxo do worker: Frame.io → download → thumb animada → upload → rascunho no banco.

Trabalhos (tabela jobs):
  ingest   arquivo novo do Frame.io (webhook ou polling) → cria/atualiza o projeto como rascunho
  thumb    "Gerar nova thumb" no admin → novos trechos sorteados
  suggest  "Sugerir outra" no admin → nova sugestão do Claude
  link     link de vídeo colado no admin (YouTube, Vimeo, Drive, .mp4…) → thumb automática
"""
from __future__ import annotations

import datetime as dt
import random
import shutil
import time
from pathlib import Path

from . import config, links, thumbs
from .frameio import Frameio, FrameioError
from .log import StepLogger, console
from .suggest import suggest

TMP = Path(__file__).parent / ".tmp"
MAX_NOT_READY_ATTEMPTS = 12


class NotReady(Exception):
    """O arquivo ainda não tem link de download (Frame.io processando) — tentar de novo mais tarde."""


def now() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat()


# ---------------------------------------------------------------- fila
def process_queue(db, max_jobs: int = 20):
    requeued = db.rpc("requeue_stale_jobs", {"p_minutes": 30})
    if requeued:
        console("fila", f"{requeued} trabalho(s) preso(s) voltaram para a fila")
    fio = Frameio(db)
    for _ in range(max_jobs):
        jobs = db.rpc("claim_job")
        if not jobs:
            return
        run_job(db, fio, jobs[0])


def run_job(db, fio: Frameio, job: dict):
    log = StepLogger(db, job.get("project_id"), job["id"])
    log("job", f"início: {job['kind']} (tentativa {job['attempts']})")
    try:
        if job["kind"] == "ingest":
            ingest(db, fio, job, log)
        elif job["kind"] == "thumb":
            regenerate_thumb(db, fio, job, log)
        elif job["kind"] == "suggest":
            regenerate_suggestion(db, fio, job, log)
        elif job["kind"] == "link":
            from_link(db, fio, job, log)
        db.update("jobs", {"status": "concluido", "finished_at": now(), "error": None}, id=job["id"])
        log("job", "concluído")
    except NotReady as e:
        retry = job["attempts"] < MAX_NOT_READY_ATTEMPTS
        db.update("jobs", {"status": "pendente" if retry else "falhou", "error": str(e)}, id=job["id"])
        log("frameio", f"{e} — {'vou tentar de novo no próximo ciclo' if retry else 'desisti'}", "warn" if retry else "error")
        if not retry and log.project_id:
            db.update("projects", {"status": "falhou", "error": str(e)}, id=log.project_id)
    except Exception as e:  # qualquer erro vira status "falhou", visível no admin
        msg = f"{type(e).__name__}: {e}"
        db.update("jobs", {"status": "falhou", "finished_at": now(), "error": msg[:2000]}, id=job["id"])
        log("erro", msg, "error")
        if log.project_id:
            patch = {"error": f"[{job['kind']}] {msg}"[:2000]}
            if job["kind"] == "ingest":
                patch["status"] = "falhou"
            elif job["kind"] == "link":
                cur = db.get("projects", id=log.project_id) or {}
                if cur.get("status") != "publicado":   # projeto publicado continua no ar
                    patch["status"] = "falhou"
            db.update("projects", patch, id=log.project_id)


# ---------------------------------------------------------------- etapas
def _ids(job: dict) -> tuple[str, str]:
    p = job.get("payload") or {}
    file_id = job.get("frameio_file_id") or p.get("file_id")
    account_id = p.get("account_id") or config.FRAMEIO_ACCOUNT_ID
    if not file_id or not account_id:
        raise RuntimeError("Trabalho sem file_id ou account_id do Frame.io.")
    return file_id, account_id


def _fetch_video(fio: Frameio, account_id: str, file_id: str, work: Path, log) -> tuple[dict, Path]:
    file = fio.get_file(account_id, file_id)
    log("frameio", f"arquivo: {file.get('name')} ({file.get('media_type') or 'tipo ?'}, {int(file.get('file_size') or 0) / 1e6:.0f} MB)")
    # Master grande demais (ex.: ProRes de 1 h): baixa a cópia em alta do próprio Frame.io.
    too_big = int(file.get("file_size") or 0) > config.MAX_DOWNLOAD_GB * 1024 ** 3
    if too_big:
        log("frameio", f"original passa de {config.MAX_DOWNLOAD_GB:g} GB — usando a versão em alta do Frame.io")
    try:
        url, quality = fio.download_url(file, skip=("original",) if too_big else ())
    except FrameioError as e:
        raise NotReady(str(e))
    suffix = Path(file.get("name") or "video.mp4").suffix or ".mp4"
    src = work / f"source{suffix}"
    t0 = time.time()
    size = fio.download(url, src)
    log("download", f"baixado ({quality}) {size / 1e6:.0f} MB em {time.time() - t0:.0f}s")
    return file, src


# Colunas da migration 0028 (orientação). Sem ela no banco, o worker grava o resto e segue.
ORIENTATION_COLS = ("orientation", "orientation_manual", "video_width", "video_height")
ORIENTATION_NAME = {"v": "vertical", "h": "horizontal"}


def save_project(db, project_id: str, patch: dict):
    """db.update de projects tolerante à migration 0028 ainda não aplicada (colunas de orientação)."""
    try:
        return db.update("projects", patch, id=project_id)
    except RuntimeError as e:
        if not any(c in patch for c in ORIENTATION_COLS) or not any(c in str(e) for c in ORIENTATION_COLS):
            raise
        return db.update("projects", {k: v for k, v in patch.items() if k not in ORIENTATION_COLS}, id=project_id)


def _orientation_patch(db, project_id: str, r: "thumbs.ThumbResult", log) -> dict:
    """Tamanho real do vídeo e orientação detectada — sem tocar na orientação escolhida à mão no painel."""
    patch: dict = {"video_width": r.width, "video_height": r.height}
    cur = db.get("projects", id=project_id) or {}
    if cur.get("orientation_manual"):
        log("thumb", f"vídeo {r.width}×{r.height} ({ORIENTATION_NAME[r.orientation]}); "
                     f"orientação escolhida no painel mantida: {ORIENTATION_NAME.get(cur.get('orientation'), cur.get('orientation'))}")
    else:
        patch["orientation"] = r.orientation
        log("thumb", f"vídeo {r.width}×{r.height}: orientação detectada {ORIENTATION_NAME[r.orientation]}")
    return patch


def _make_and_upload_thumb(db, project_id: str, src: Path, work: Path, log, seed: int | None = None) -> dict:
    t0 = time.time()
    r = thumbs.build(src, work / "thumb", seed=seed)
    log("thumb", f"gerada em {time.time() - t0:.0f}s · duração {r.duration:.1f}s · trechos {r.points} · "
                 f"{r.out_width}×{r.out_height} (proporção original, sem recorte)")
    stamp = dt.datetime.now().strftime("%Y%m%d%H%M%S")
    base = f"projects/{project_id}"
    db.upload(r.poster, f"{base}/poster-{stamp}.jpg", "image/jpeg")   # irmão JPG para prévias de link
    urls = {
        "clip_mp4_url": db.upload(r.mp4, f"{base}/thumb-{stamp}.mp4", "video/mp4"),
        "clip_webm_url": db.upload(r.webm, f"{base}/thumb-{stamp}.webm", "video/webm"),
        "cover_url": db.upload(r.poster_webp, f"{base}/poster-{stamp}.webp", "image/webp"),
        "duration_seconds": round(r.duration, 2),
        **_orientation_patch(db, project_id, r, log),
    }
    log("upload", f"thumb MP4 {r.mp4.stat().st_size // 1024} KB, WebM {r.webm.stat().st_size // 1024} KB e fallback enviados")
    return {**urls, "_frames": r.frames}


def _store_full_video(db, project_id: str, src: Path, work: Path, log) -> str:
    """Vídeo completo → MP4 leve para a web (worker/thumbs.web_video) → R2. Devolve o endereço público."""
    t0 = time.time()
    v = thumbs.web_video(src, work / "web")
    size = v.path.stat().st_size
    log("video", f"versão para o site: {v.width}×{v.height}, {v.duration / 60:.1f} min, {size / 1e6:.0f} MB "
                 f"({v.mbps:.1f} Mb/s) em {(time.time() - t0) / 60:.1f} min")
    if not getattr(db, "r2", None) and size > config.SUPABASE_MAX_UPLOAD_MB * 1e6:
        raise RuntimeError(f"Vídeo completo de {size / 1e6:.0f} MB precisa do Cloudflare R2 configurado "
                           f"(o Supabase aceita até {config.SUPABASE_MAX_UPLOAD_MB} MB por arquivo).")
    stamp = dt.datetime.now().strftime("%Y%m%d%H%M%S")
    url = db.upload(v.path, f"projects/{project_id}/video-{stamp}.mp4", "video/mp4")
    log("upload", "vídeo completo enviado")
    return url


def ingest(db, fio: Frameio, job: dict, log: StepLogger):
    file_id, account_id = _ids(job)
    work = TMP / f"job-{job['id']}"
    try:
        file = fio.get_file(account_id, file_id)

        # Só a pasta configurada dispara o fluxo (o webhook vale para o workspace inteiro).
        if config.FRAMEIO_FOLDER_ID and file.get("parent_id") != config.FRAMEIO_FOLDER_ID:
            log("frameio", f"{file.get('name')} está fora da pasta configurada — ignorado")
            return
        media_type = (file.get("media_type") or "").lower()
        if media_type and not media_type.startswith("video"):
            log("frameio", f"{file.get('name')} não é vídeo ({media_type}) — ignorado")
            return

        folder_name = None
        try:
            if file.get("parent_id"):
                folder_name = fio.get_folder(account_id, file["parent_id"]).get("name")
        except FrameioError:
            pass

        # Cria o projeto uma única vez (frameio_file_id é único no banco).
        project = db.get("projects", frameio_file_id=file_id)
        if not project:
            project = db.insert("projects", {
                "status": "processando", "source": "frameio", "frameio_file_id": file_id,
                "frameio_account_id": account_id, "frameio_file_name": file.get("name"),
                "frameio_folder_name": folder_name,
            }, ignore_duplicates_on="frameio_file_id") or db.get("projects", frameio_file_id=file_id)
        elif project["status"] not in ("processando", "falhou"):
            log("frameio", "projeto já existe e está pronto — nada a fazer (evento duplicado)")
            return
        else:
            db.update("projects", {"status": "processando", "error": None}, id=project["id"])

        log.project_id = project["id"]
        db.update("jobs", {"project_id": project["id"]}, id=job["id"])
        log("frameio", f"projeto {project['id']} em processamento ({file.get('name')})")

        file, src = _fetch_video(fio, account_id, file_id, work, log)
        media = _make_and_upload_thumb(db, project["id"], src, work, log)
        frames = media.pop("_frames")

        if config.STORE_FULL_VIDEO:
            media["video_url"] = _store_full_video(db, project["id"], src, work, log)

        patch = {**media, "status": "rascunho", "error": None}
        try:
            s = suggest(folder_name, file.get("name"), frames)
            if s:
                patch |= {"suggested_title": s["title"], "suggested_description": s["description"]}
                log("claude", f"sugestão: {s['title']}")
        except Exception as e:  # sugestão é opcional — não derruba o rascunho
            log("claude", f"sem sugestão: {e}", "warn")

        save_project(db, project["id"], patch)
        log("rascunho", "pronto para revisão no admin")
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _project_for(db, job: dict) -> dict:
    p = db.get("projects", id=job["project_id"]) if job.get("project_id") else None
    if not p:
        raise RuntimeError("Projeto não encontrado.")
    if not p.get("frameio_file_id") and not (p.get("thumb_source_url") or p.get("video_url")):
        raise RuntimeError("O projeto não tem vídeo de origem (nem Frame.io, nem link).")
    return p


def _source_video(db, fio: Frameio, p: dict, work: Path, log) -> Path:
    """Vídeo de origem do projeto: o arquivo do Frame.io ou o link."""
    if p.get("frameio_file_id"):
        _, src = _fetch_video(fio, p.get("frameio_account_id") or config.FRAMEIO_ACCOUNT_ID, p["frameio_file_id"], work, log)
        return src
    url = p.get("thumb_source_url") or p["video_url"]
    if links.is_frameio(url):
        _, src = _fetch_video(fio, _frameio_account(), links.frameio_file_id(url), work, log)
        return src
    return links.download(url, work, log).path


def _frameio_account() -> str:
    if not config.FRAMEIO_ACCOUNT_ID:
        raise RuntimeError("Configure FRAMEIO_ACCOUNT_ID para usar links do Frame.io.")
    return config.FRAMEIO_ACCOUNT_ID


def regenerate_thumb(db, fio: Frameio, job: dict, log: StepLogger):
    p = _project_for(db, job)
    work = TMP / f"job-{job['id']}"
    try:
        src = _source_video(db, fio, p, work, log)
        media = _make_and_upload_thumb(db, p["id"], src, work, log, seed=random.randrange(1 << 30))
        media.pop("_frames")
        save_project(db, p["id"], {**media, "error": None})
        log("thumb", "nova thumb aplicada")
    finally:
        shutil.rmtree(work, ignore_errors=True)


def regenerate_suggestion(db, fio: Frameio, job: dict, log: StepLogger):
    if not config.ANTHROPIC_API_KEY:
        raise RuntimeError("ANTHROPIC_API_KEY não configurada.")
    p = _project_for(db, job)
    work = TMP / f"job-{job['id']}"
    try:
        src = _source_video(db, fio, p, work, log)
        s = suggest(p.get("frameio_folder_name"), p.get("frameio_file_name"), thumbs.extract_frames(src, work / "frames"))
        db.update("projects", {"suggested_title": s["title"], "suggested_description": s["description"]}, id=p["id"])
        log("claude", f"nova sugestão: {s['title']}")
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _is_auto(url: str | None) -> bool:
    """Imagem gerada pelo sistema (pode ser trocada); cards e fotos manuais ficam.

    "Nossa" = Supabase Storage ou o domínio de mídia (R2). Os arquivos fixos do site, que vieram de
    public/media, ficam no R2 sob /site/, e as capas enviadas pelo painel, sob /projetos/: as duas contam
    como escolhidas à mão (não são trocadas). As geradas pelo worker ficam sob /projects/.
    """
    if not url:
        return True
    if "/storage/v1/object/public/" in url:
        return True
    base = config.MEDIA_PUBLIC_URL + "/"
    return url.startswith(base) and not url.startswith((base + "site/", base + "projetos/"))


def from_link(db, fio: Frameio, job: dict, log: StepLogger):
    """Link colado no admin → baixa → thumb animada → completa o que estiver vazio.

    Link do Frame.io: o arquivo é baixado pela API (conta autorizada) e, além da thumb, vira o vídeo
    completo do projeto: uma versão leve para a web vai para o R2 e passa a ser o "Link do projeto final".
    """
    p = db.get("projects", id=job.get("project_id")) if job.get("project_id") else None
    if not p:
        raise RuntimeError("Projeto não encontrado.")
    url = (job.get("payload") or {}).get("url") or p.get("video_url")
    if not url:
        raise RuntimeError("Nenhum link de vídeo informado.")
    was_published = p["status"] == "publicado"
    if not was_published:
        db.update("projects", {"status": "processando", "error": None}, id=p["id"])
    log("link", f"link: {url}")

    work = TMP / f"job-{job['id']}"
    try:
        if links.is_frameio(url):
            file, src = _fetch_video(fio, _frameio_account(), links.frameio_file_id(url), work, log)
            video = links.LinkVideo(src, "frameio", {"plataforma": "Frame.io", "titulo": Path(file.get("name") or "").stem or None})
        else:
            video = links.download(url, work, log)
        media = _make_and_upload_thumb(db, p["id"], video.path, work, log, seed=random.randrange(1 << 30))
        frames = media.pop("_frames")
        if not _is_auto(p.get("cover_url")):
            media.pop("cover_url")          # mantém a capa escolhida (ex.: card do portfólio)
            log("thumb", "capa atual mantida; o quadro gerado fica só como poster do vídeo")

        info = {k: v for k, v in video.info.items() if v}
        patch: dict = {**media, "thumb_source_url": url, "link_info": info, "error": None}
        if video.kind == "frameio":
            # O link de revisão do Frame.io não toca no site: o vídeo do projeto passa a ser a cópia no R2.
            patch["video_url"] = _store_full_video(db, p["id"], video.path, work, log)
        elif not p.get("video_url"):
            patch["video_url"] = url
        if not p.get("year") and info.get("ano"):
            patch["year"] = info["ano"]

        # números públicos do link (sem sobrescrever o que foi digitado à mão)
        results = dict(p.get("results") or {})
        added = [k for k in ("views", "curtidas", "comentarios") if info.get(k) is not None and k not in results]
        for k in added:
            results[k] = int(info[k])
        if added:
            results.setdefault("fonte", info.get("plataforma") or "link")
            patch["results"] = results
            log("link", f"números públicos: " + ", ".join(f"{k} {results[k]}" for k in added))

        if info.get("titulo") and not p.get("suggested_title"):
            patch["suggested_title"] = info["titulo"][:120]
        try:
            s = suggest(info.get("canal"), info.get("titulo") or Path(url).name, frames)
            if s:
                patch |= {"suggested_title": s["title"], "suggested_description": s["description"]}
                log("claude", f"sugestão: {s['title']}")
        except Exception as e:
            log("claude", f"sem sugestão: {e}", "warn")

        if not was_published:
            patch["status"] = "rascunho"
        save_project(db, p["id"], patch)
        log("rascunho" if not was_published else "thumb", "thumb pronta a partir do link")
    finally:
        shutil.rmtree(work, ignore_errors=True)


# ---------------------------------------------------------------- plano B: polling
def poll_frameio(db):
    """Sem webhook: lista a pasta e enfileira arquivos que ainda não conhecemos (a função do banco evita duplicar)."""
    if not (config.FRAMEIO_ACCOUNT_ID and config.FRAMEIO_FOLDER_ID):
        console("poll", "FRAMEIO_ACCOUNT_ID e FRAMEIO_FOLDER_ID são necessários para o polling", "warn")
        return
    files = Frameio(db).list_folder_files(config.FRAMEIO_ACCOUNT_ID, config.FRAMEIO_FOLDER_ID)
    new = sum(1 for f in files if db.rpc("enqueue_frameio_file", {"p_file_id": f["id"], "p_account_id": config.FRAMEIO_ACCOUNT_ID, "p_event": "poll"}))
    console("poll", f"{len(files)} arquivo(s) na pasta · {new} novo(s) na fila")
