"""Atualiza os números públicos dos projetos (views, curtidas…) para o dashboard do painel.

Comando: `python -m worker metricas` (o GitHub Actions roda 1 vez por dia).
- Instagram (post com instagram_media_id, ou link do Instagram em video_url): pela API da conta
  (INSTAGRAM_ACCESS_TOKEN) → views, alcance, curtidas, comentários, salvamentos e compartilhamentos.
- YouTube / Vimeo: dados públicos pelo yt-dlp (sem baixar o vídeo) → views, curtidas, comentários.
Grava em projects.results (coluna que já existe). Número só sobe: se o novo for menor que o
que está lá (ex.: digitado à mão), mantém o maior.
"""
from __future__ import annotations

import datetime as dt
import re

import requests

from . import config
from .log import console

YT_VIMEO = re.compile(r"(youtube\.com|youtu\.be|vimeo\.com)", re.I)
IG_LINK = re.compile(r"instagram\.com/(?:[\w.]+/)?(p|reel|tv)/([\w-]+)", re.I)
CAMPOS = ("views", "alcance", "curtidas", "comentarios", "salvamentos", "compartilhamentos")


def _ig(path: str, params: dict) -> dict:
    r = requests.get(f"{config.INSTAGRAM_API}/{path}", params={**params, "access_token": config.INSTAGRAM_ACCESS_TOKEN}, timeout=30)
    if r.status_code >= 400:
        raise RuntimeError(f"Instagram {r.status_code}: {r.text[:200]}")
    return r.json()


def instagram_numeros(media_id: str) -> dict:
    """Curtidas/comentários do post + views/alcance/salvos/compartilhamentos dos insights."""
    out: dict = {}
    base = _ig(media_id, {"fields": "like_count,comments_count"})
    if base.get("like_count") is not None:
        out["curtidas"] = base["like_count"]
    if base.get("comments_count") is not None:
        out["comentarios"] = base["comments_count"]
    nomes = {"views": "views", "reach": "alcance", "saved": "salvamentos", "shares": "compartilhamentos"}
    # nem todo tipo de post aceita todas as métricas: tenta todas, e se recusar, uma por uma
    pedidos = [",".join(nomes)] + list(nomes)
    for metricas in pedidos:
        try:
            data = _ig(f"{media_id}/insights", {"metric": metricas}).get("data", [])
        except RuntimeError:
            continue
        for d in data:
            v = (d.get("values") or [{}])[0].get("value", d.get("total_value", {}).get("value"))
            if d.get("name") in nomes and isinstance(v, (int, float)):
                out[nomes[d["name"]]] = int(v)
        if metricas == pedidos[0] and data:
            break
    return out


def link_numeros(url: str) -> dict:
    """Views/curtidas/comentários públicos de YouTube ou Vimeo, sem baixar o vídeo."""
    import yt_dlp
    with yt_dlp.YoutubeDL({"quiet": True, "no_warnings": True, "skip_download": True}) as ydl:
        info = ydl.extract_info(url, download=False)
    pares = {"views": "view_count", "curtidas": "like_count", "comentarios": "comment_count"}
    return {k: int(info[v]) for k, v in pares.items() if isinstance(info.get(v), (int, float))}


def mescla(atual: dict, novos: dict, fonte: str, agora: str) -> dict | None:
    """Junta os números novos sem baixar nenhum. Devolve None se nada mudou."""
    res = dict(atual or {})
    if not novos:
        return None
    for k in CAMPOS:
        if k not in novos:
            continue
        velho = res.get(k)
        try:
            velho_n = int(velho) if velho not in (None, "") else None
        except (TypeError, ValueError):
            velho_n = None
        if velho_n is None or novos[k] > velho_n:
            res[k] = novos[k]
    res["fonte"] = fonte
    res["atualizado_em"] = agora  # grava mesmo sem mudança: o dashboard mostra quando conferiu
    return res


def _mapa_instagram() -> dict[str, str]:
    """shortcode do post → id da mídia (para projetos que só têm o link do Instagram)."""
    from .instagram import list_media
    out = {}
    for m in list_media(500):
        g = IG_LINK.search(m.get("permalink") or "")
        if g:
            out[g.group(2)] = m["id"]
    return out


def atualizar_metricas(db) -> int:
    projetos = db.select("projects", status="publicado")
    projetos += [p for p in db.select("projects") if p.get("instagram_media_id") and p.get("status") != "publicado"]
    agora = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    mapa: dict[str, str] | None = None
    feitos = 0
    for p in projetos:
        url = p.get("video_url") or ""
        try:
            media_id = p.get("instagram_media_id")
            g = IG_LINK.search(url) or IG_LINK.search(p.get("instagram_permalink") or "")
            if (media_id or g) and config.INSTAGRAM_ACCESS_TOKEN:
                if not media_id:
                    mapa = mapa if mapa is not None else _mapa_instagram()
                    media_id = mapa.get(g.group(2))
                if not media_id:
                    continue  # post de outra conta: a API só lê os posts da sua conta
                novos, fonte = instagram_numeros(media_id), "Instagram"
            elif YT_VIMEO.search(url):
                novos, fonte = link_numeros(url), ("Vimeo" if "vimeo" in url.lower() else "YouTube")
            else:
                continue
            res = mescla(p.get("results") or {}, novos, fonte, agora)
            if res is not None:
                db.update("projects", {"results": res}, id=p["id"])
                feitos += 1
        except Exception as e:  # um link quebrado não para os outros
            console("metricas", f"{p.get('slug')}: {str(e)[:160]}", "warn")
    console("metricas", f"{feitos} projeto(s) com números atualizados")
    return feitos
