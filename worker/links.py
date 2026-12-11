"""Baixa um vídeo a partir de um link colado no admin.

- Link direto de arquivo (.mp4, .mov, .webm, ou servidor que responde video/*) → download simples.
- YouTube, Vimeo, Google Drive, Dropbox, Instagram e centenas de outros → yt-dlp.

Para a thumb basta a imagem: baixamos só a trilha de vídeo, até 1080p (lado maior até 1920, vertical ou horizontal).
Também devolve dados públicos do link (título, canal, data, views…) para pré-preencher o projeto.
"""
from __future__ import annotations

import ipaddress
import re
import socket
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import urlparse

import requests

from . import config

DIRECT_EXT = re.compile(r"\.(mp4|m4v|mov|webm|mkv)(\?|$)", re.I)


class LinkError(RuntimeError):
    pass


@dataclass
class LinkVideo:
    path: Path
    kind: str                      # "direto" | "plataforma"
    info: dict = field(default_factory=dict)


def _check_url(url: str) -> str:
    """Só http(s) e nada de endereço interno (o link vem de um formulário)."""
    u = urlparse(url.strip())
    if u.scheme not in ("http", "https") or not u.hostname:
        raise LinkError("Use um link http(s) completo.")
    if config.ALLOW_PRIVATE_LINKS:
        return url.strip()
    try:
        for fam, *_rest, addr in socket.getaddrinfo(u.hostname, None):
            ip = ipaddress.ip_address(addr[0])
            if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
                raise LinkError("Esse link aponta para um endereço interno — não é permitido.")
    except socket.gaierror:
        raise LinkError(f"Não encontrei o endereço {u.hostname}.")
    return url.strip()


def normalize(url: str) -> str:
    """Ajustes para links de compartilhamento comuns virarem download."""
    u = url.strip()
    if "dropbox.com" in u:
        u = re.sub(r"([?&])dl=0", r"\1dl=1", u)
        if "dl=1" not in u and "raw=1" not in u:
            u += ("&" if "?" in u else "?") + "dl=1"
    return u


def _request(method: str, url: str, **kw) -> requests.Response:
    """Segue até 5 redirecionamentos, conferindo cada destino (nada de rede interna no meio do caminho)."""
    for _ in range(6):
        r = requests.request(method, _check_url(url), allow_redirects=False, **kw)
        if r.is_redirect or r.status_code in (301, 302, 303, 307, 308):
            loc = r.headers.get("location")
            r.close()
            if not loc:
                break
            url = requests.compat.urljoin(url, loc)
            continue
        return r
    raise LinkError("Redirecionamentos demais nesse link.")


UUID = r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"


def is_frameio(url: str) -> bool:
    h = (urlparse(url.strip()).hostname or "").lower()
    return h == "f.io" or h == "frame.io" or h.endswith(".frame.io")


def frameio_file_id(url: str) -> str:
    """ID do arquivo num link do Frame.io (o download em si é feito pela API, com a conta autorizada).

    Aceita o endereço do arquivo aberto no Frame.io e links de compartilhamento que apontam para um arquivo:
      next.frame.io/project/<projeto>[/<pasta>]/view/<arquivo>
      next.frame.io/share/<compartilhamento>/view/<arquivo>
      app.frame.io/player/<arquivo>  ·  app.frame.io/reviews/<token>/<arquivo>
      f.io/<código>  (link curto: segue o redirecionamento até um dos formatos acima)
    """
    url = url.strip()
    if (urlparse(url).hostname or "").lower() == "f.io":
        r = _request("GET", url, timeout=20)      # _request confere cada destino do redirecionamento
        url = r.url
        r.close()
    path = urlparse(url).path
    for pat in (rf"/view/({UUID})", rf"/player/({UUID})", rf"/reviews/[^/]+/({UUID})"):
        m = re.search(pat, path)
        if m:
            return m.group(1).lower()
    raise LinkError("Não achei o arquivo nesse link do Frame.io. Abra o vídeo no Frame.io e copie o endereço "
                    "da barra do navegador (ele termina em /view/<código do arquivo>).")


def is_direct(url: str) -> bool:
    if DIRECT_EXT.search(urlparse(url).path):
        return True
    try:
        h = _request("HEAD", url, timeout=15)
        return h.headers.get("content-type", "").startswith("video/")
    except (requests.RequestException, LinkError):
        return False


def download(url: str, work: Path, log) -> LinkVideo:
    url = normalize(_check_url(url))
    work.mkdir(parents=True, exist_ok=True)
    limit = config.MAX_DOWNLOAD_GB * 1024 ** 3

    if is_direct(url):
        dest = work / ("source" + (Path(urlparse(url).path).suffix or ".mp4"))
        total = 0
        with _request("GET", url, stream=True, timeout=(30, 300)) as r:
            r.raise_for_status()
            with open(dest, "wb") as f:
                for chunk in r.iter_content(1024 * 1024):
                    total += len(chunk)
                    if total > limit:
                        raise LinkError(f"Arquivo maior que {config.MAX_DOWNLOAD_GB} GB.")
                    f.write(chunk)
        log("download", f"arquivo direto baixado ({total / 1e6:.0f} MB)")
        return LinkVideo(dest, "direto", {})

    import yt_dlp

    opts = {
        "outtmpl": str(work / "source.%(ext)s"),
        # só vídeo (a thumb não tem som), até 1080p — medido pelo lado MAIOR ≤ 1920, para vídeo vertical
        # (1080×1920) não cair para 608×1080; cai para o melhor disponível
        "format": "bv*[height<=1920][width<=1920][ext=mp4]/bv*[height<=1920][width<=1920]/b[height<=1920][width<=1920]/bv*/b",
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "max_filesize": int(limit),
        "retries": 3,
    }
    try:
        with yt_dlp.YoutubeDL(opts) as ydl:
            info = ydl.extract_info(url, download=True)
    except yt_dlp.utils.DownloadError as e:
        msg = re.sub(r"\x1b\[[0-9;]*m", "", str(e)).replace("ERROR: ", "")
        raise LinkError(f"Não consegui baixar pelo link: {msg[:300]}")
    files = sorted(work.glob("source.*"), key=lambda p: p.stat().st_size, reverse=True)
    if not files:
        raise LinkError("O download terminou sem arquivo de vídeo.")
    log("download", f"baixado de {info.get('extractor_key') or 'plataforma'} "
                    f"({info.get('width') or '?'}×{info.get('height') or '?'}, {files[0].stat().st_size / 1e6:.0f} MB)")
    return LinkVideo(files[0], "plataforma", public_info(info))


def public_info(info: dict) -> dict:
    """Só o que é público e útil para o projeto."""
    year = (info.get("upload_date") or "")[:4] or None
    out = {
        "plataforma": info.get("extractor_key"),
        "titulo": info.get("title"),
        "canal": info.get("uploader") or info.get("channel"),
        "ano": year,
        "duracao": info.get("duration"),
        "url": info.get("webpage_url"),
        "views": info.get("view_count"),
        "curtidas": info.get("like_count"),
        "comentarios": info.get("comment_count"),
    }
    return {k: v for k, v in out.items() if v not in (None, "")}
