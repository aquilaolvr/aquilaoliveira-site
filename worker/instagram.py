"""Importa posts do Instagram como rascunhos de projeto.

Fluxo (comando `python -m worker instagram`, ou dentro do `once` com INSTAGRAM_POLL=true):
1. Lê os posts da conta pela API do Instagram (token em INSTAGRAM_ACCESS_TOKEN).
2. Para cada post ainda não visto, decide se é projeto:
   - com ANTHROPIC_API_KEY: o Claude lê a legenda e responde se é trabalho e sugere título, cliente e categoria;
   - sem Claude: só entra o post cuja legenda tem a hashtag de INSTAGRAM_PROJECT_TAG (padrão #portfolio).
3. Projeto entra SEMPRE como rascunho (o operador revisa e publica no painel):
   - foto: vira a capa;
   - carrossel: a 1ª foto vira capa e todas viram `stills` (no site elas passam sozinhas, como um GIF);
   - vídeo/reels: gera a thumb animada no padrão do site (mesmo FFmpeg do Frame.io).
   A legenda (sem as hashtags) vira a descrição do projeto.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import shutil
from pathlib import Path
from urllib.parse import urlparse

import requests

from . import config
from .log import StepLogger, console

FIELDS = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{media_type,media_url,thumbnail_url}"
# A mídia do Instagram só vem destes servidores; qualquer outro endereço é recusado.
MEDIA_HOSTS = (".cdninstagram.com", ".fbcdn.net")
CATEGORIES = ("tv", "eventos", "publicidade", "politica")


class InstagramError(RuntimeError):
    pass


def _get(url: str, params: dict | None = None) -> dict:
    r = requests.get(url, params=params, timeout=30)
    if r.status_code >= 400:
        raise InstagramError(f"Instagram {r.status_code}: {r.text[:300]}")
    return r.json()


def list_media(limit: int) -> list[dict]:
    """Posts da conta, do mais novo para o mais antigo (pagina até `limit`)."""
    if not config.INSTAGRAM_ACCESS_TOKEN:
        raise InstagramError("INSTAGRAM_ACCESS_TOKEN não configurado")
    url = f"{config.INSTAGRAM_API}/me/media"
    params: dict | None = {"fields": FIELDS, "limit": min(limit, 50), "access_token": config.INSTAGRAM_ACCESS_TOKEN}
    out: list[dict] = []
    while url and len(out) < limit:
        data = _get(url, params)
        out += data.get("data", [])
        nxt = (data.get("paging") or {}).get("next")
        # a próxima página já traz os parâmetros; só seguimos se for o mesmo host da API
        url = nxt if nxt and urlparse(nxt).netloc == urlparse(config.INSTAGRAM_API).netloc else None
        params = None
    return out[:limit]


def clean_caption(caption: str | None) -> str:
    text = re.sub(r"(?:^|\s)#[\wÀ-ÿ]+", "", caption or "")
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def media_items(post: dict) -> list[dict]:
    """[{type: IMAGE|VIDEO, url, thumb}] — carrossel abre os filhos; post simples vira lista de 1."""
    kids = (post.get("children") or {}).get("data") or [post]
    return [{"type": k.get("media_type"), "url": k.get("media_url"), "thumb": k.get("thumbnail_url")} for k in kids if k.get("media_url")]


def _download(url: str, dest: Path) -> Path:
    host = urlparse(url).hostname or ""
    if urlparse(url).scheme != "https" or not host.endswith(MEDIA_HOSTS):
        raise InstagramError(f"endereço de mídia inesperado: {host}")
    max_bytes = int(config.MAX_DOWNLOAD_GB * 1024 ** 3)
    with requests.get(url, stream=True, timeout=60, allow_redirects=False) as r:
        if r.status_code != 200:
            raise InstagramError(f"download {r.status_code}")
        total = 0
        with open(dest, "wb") as f:
            for chunk in r.iter_content(1 << 20):
                total += len(chunk)
                if total > max_bytes:
                    raise InstagramError("arquivo grande demais")
                f.write(chunk)
    return dest


CLASSIFY_SCHEMA = {
    "type": "object",
    "properties": {
        "is_project": {"type": "boolean", "description": "true se o post mostra um trabalho audiovisual feito por Áquila (clipe, cobertura, campanha, filme, evento); false para posts pessoais, avisos, memes ou repost sem autoria"},
        "title": {"type": "string", "description": "Título curto do trabalho, até 60 caracteres"},
        "client": {"type": "string", "description": "Cliente, artista ou evento; vazio se não aparece"},
        "category": {"type": "string", "enum": list(CATEGORIES)},
        "role": {"type": "string", "description": "O que Áquila fez (ex.: Direção, Edição, Cobertura em tempo real); vazio se não aparece"},
        "year": {"type": "string", "description": "Ano do trabalho, se der para saber; senão vazio"},
    },
    "required": ["is_project", "title", "client", "category", "role", "year"],
    "additionalProperties": False,
}

CLASSIFY_PROMPT = """Você organiza o portfólio de Áquila Oliveira, diretor audiovisual de Salvador (Bahia).
Abaixo está a legenda de um post do Instagram dele (publicado em {date}). Diga se é um TRABALHO para o portfólio
e preencha os campos só com o que a legenda diz — não invente nomes. Categorias: tv (televisão e videoclipes),
eventos (aftermovies, festivais, cobertura), publicidade (marcas, institucional, documentário), politica.

Legenda:
\"\"\"{caption}\"\"\""""


def classify(post: dict) -> dict | None:
    """Com Claude: {is_project, title, client, category, role, year}. Sem Claude: regra da hashtag."""
    caption = post.get("caption") or ""
    if not config.ANTHROPIC_API_KEY:
        tag = (config.INSTAGRAM_PROJECT_TAG or "").lower()
        if tag and tag in caption.lower():
            first = clean_caption(caption).split("\n")[0][:60]
            return {"is_project": True, "title": first, "client": "", "category": "eventos", "role": "", "year": (post.get("timestamp") or "")[:4]}
        return {"is_project": False}
    import anthropic

    client = anthropic.Anthropic(api_key=config.ANTHROPIC_API_KEY)
    response = client.beta.messages.create(
        model=config.CLAUDE_MODEL,
        max_tokens=4000,
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
        output_config={"effort": "low", "format": {"type": "json_schema", "schema": CLASSIFY_SCHEMA}},
        messages=[{"role": "user", "content": CLASSIFY_PROMPT.format(date=(post.get("timestamp") or "")[:10], caption=caption[:4000])}],
    )
    if response.stop_reason == "refusal":
        return None
    text = next((b.text for b in response.content if b.type == "text"), "")
    return json.loads(text)


def import_post(db, post: dict, info: dict, work: Path) -> dict:
    """Cria o rascunho com capa, fotos do carrossel e/ou thumb animada do vídeo."""
    from .pipeline import _make_and_upload_thumb, save_project  # mesmo padrão de thumb do Frame.io

    project = db.insert("projects", {
        "status": "processando", "source": "instagram",
        "instagram_media_id": post["id"], "instagram_permalink": post.get("permalink"),
        "title": None, "suggested_title": (info.get("title") or "")[:120] or None,
        "client": info.get("client") or None,
        "category": info.get("category") if info.get("category") in CATEGORIES else None,
        "role": info.get("role") or None, "year": info.get("year") or (post.get("timestamp") or "")[:4] or None,
        "description": clean_caption(post.get("caption"))[:4000] or None,
        "video_url": post.get("permalink"),
    }, ignore_duplicates_on="instagram_media_id") or db.get("projects", instagram_media_id=post["id"])
    log = StepLogger(db, project["id"])
    log("instagram", f"post {post.get('permalink')} → rascunho")

    stamp = dt.datetime.now().strftime("%Y%m%d%H%M%S")
    base = f"projects/{project['id']}"
    stills: list[str] = []
    patch: dict = {}
    for n, item in enumerate(media_items(post)):
        if item["type"] == "VIDEO":
            src = _download(item["url"], work / f"video-{n}.mp4")
            if "clip_mp4_url" not in patch:  # o primeiro vídeo vira a thumb animada
                media = _make_and_upload_thumb(db, project["id"], src, work / f"t{n}", log)
                media.pop("_frames", None)
                patch |= media
            if item.get("thumb"):
                img = _download(item["thumb"], work / f"img-{n}.jpg")
                stills.append(db.upload(img, f"{base}/ig-{stamp}-{n}.jpg", "image/jpeg"))
        else:
            img = _download(item["url"], work / f"img-{n}.jpg")
            stills.append(db.upload(img, f"{base}/ig-{stamp}-{n}.jpg", "image/jpeg"))
    if stills and "cover_url" not in patch:
        patch["cover_url"] = stills[0]
    patch |= {"stills": stills, "status": "rascunho", "error": None}
    save_project(db, project["id"], patch)
    log("rascunho", f"{len(stills)} foto(s){' + thumb animada' if 'clip_mp4_url' in patch else ''} — pronto para revisão no painel")
    return project


def poll_instagram(db, limit: int | None = None) -> int:
    """Importa posts novos. Devolve quantos rascunhos foram criados."""
    if not config.INSTAGRAM_ACCESS_TOKEN:
        console("instagram", "INSTAGRAM_ACCESS_TOKEN não configurado — pulando", "warn")
        return 0
    created = 0
    for post in list_media(limit or config.INSTAGRAM_LIMIT):
        if db.get("instagram_seen", media_id=post["id"]):
            continue
        try:
            info = classify(post) or {"is_project": False}
        except Exception as e:  # classificação falhou: tenta de novo na próxima rodada
            console("instagram", f"post {post['id']}: não consegui classificar ({e})", "warn")
            continue
        db.insert("instagram_seen", {"media_id": post["id"], "is_project": bool(info.get("is_project")),
                                     "permalink": post.get("permalink")}, ignore_duplicates_on="media_id")
        if not info.get("is_project"):
            continue
        work = Path("worker/.tmp") / f"ig-{post['id']}"
        work.mkdir(parents=True, exist_ok=True)
        try:
            import_post(db, post, info, work)
            created += 1
        except Exception as e:
            console("instagram", f"post {post['id']}: falhou ({e})", "error")
            p = db.get("projects", instagram_media_id=post["id"])
            if p:
                db.update("projects", {"status": "falhou", "error": str(e)[:2000]}, id=p["id"])
        finally:
            shutil.rmtree(work, ignore_errors=True)
    console("instagram", f"{created} rascunho(s) novo(s)")
    return created
