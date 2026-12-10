"""Envio de mídia para o Cloudflare R2 (API compatível com S3), sem dependência nova.

A assinatura é a AWS Signature V4 (região "auto", serviço "s3"), feita aqui com hashlib/hmac.
O arquivo sobe com Cache-Control de 1 ano: os nomes levam data/hora e nunca são reaproveitados.

A URL pública é MEDIA_PUBLIC_URL + "/" + chave (ex.: https://media.aquilaoliveira.com/projects/<id>/thumb-….mp4),
servida pelo domínio personalizado ligado ao bucket na Cloudflare.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import hmac
import mimetypes
from pathlib import Path
from urllib.parse import quote

import requests

from . import config

CACHE_LONG = "public, max-age=31536000, immutable"
MAX_SINGLE_PUT = 5 * 1024**3   # limite do R2 para um PUT único (5 GB)
EMPTY_SHA256 = hashlib.sha256(b"").hexdigest()


def _hmac(key: bytes, msg: str) -> bytes:
    return hmac.new(key, msg.encode(), hashlib.sha256).digest()


def sign_v4(method: str, url_path: str, query: str, headers: dict[str, str], payload_sha256: str,
            access_key: str, secret_key: str, region: str, amz_date: str, service: str = "s3") -> str:
    """Devolve o cabeçalho Authorization (SigV4). `headers` precisa conter host e x-amz-date;
    todos os cabeçalhos passados entram na assinatura. `url_path` já vem codificado."""
    lower = {k.lower().strip(): " ".join(str(v).split()) for k, v in headers.items()}
    names = sorted(lower)
    canonical = "\n".join([
        method, url_path, query,
        "".join(f"{n}:{lower[n]}\n" for n in names),
        ";".join(names),
        payload_sha256,
    ])
    day = amz_date[:8]
    scope = f"{day}/{region}/{service}/aws4_request"
    to_sign = "\n".join(["AWS4-HMAC-SHA256", amz_date, scope, hashlib.sha256(canonical.encode()).hexdigest()])
    k = _hmac(_hmac(_hmac(_hmac(f"AWS4{secret_key}".encode(), day), region), service), "aws4_request")
    signature = hmac.new(k, to_sign.encode(), hashlib.sha256).hexdigest()
    return f"AWS4-HMAC-SHA256 Credential={access_key}/{scope}, SignedHeaders={';'.join(names)}, Signature={signature}"


def _file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def r2_configured() -> bool:
    return bool(config.R2_ACCOUNT_ID and config.R2_ACCESS_KEY_ID and config.R2_SECRET_ACCESS_KEY and config.R2_BUCKET)


class R2:
    def __init__(self, account_id: str | None = None, access_key: str | None = None, secret_key: str | None = None,
                 bucket: str | None = None, public_url: str | None = None):
        self.account_id = account_id or config.R2_ACCOUNT_ID
        self.access_key = access_key or config.R2_ACCESS_KEY_ID
        self.secret_key = secret_key or config.R2_SECRET_ACCESS_KEY
        self.bucket = bucket or config.R2_BUCKET
        self.public_url = (public_url or config.MEDIA_PUBLIC_URL).rstrip("/")
        if not (self.account_id and self.access_key and self.secret_key and self.bucket):
            raise RuntimeError("Configure R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY e R2_BUCKET.")
        self.host = f"{self.account_id}.r2.cloudflarestorage.com"
        self.s = requests.Session()

    # ---------- utilidades ----------
    def _path(self, key: str) -> str:
        return "/" + quote(self.bucket, safe="") + "/" + quote(key.lstrip("/"), safe="/-_.~")

    def public(self, key: str) -> str:
        return f"{self.public_url}/{quote(key.lstrip('/'), safe='/-_.~')}"

    def _request(self, method: str, key: str, extra: dict[str, str] | None = None, payload_sha256: str = EMPTY_SHA256,
                 data=None, timeout: float = 600) -> requests.Response:
        amz_date = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        path = self._path(key)
        headers = {"host": self.host, "x-amz-date": amz_date, "x-amz-content-sha256": payload_sha256, **(extra or {})}
        headers["Authorization"] = sign_v4(method, path, "", headers, payload_sha256,
                                           self.access_key, self.secret_key, "auto", amz_date)
        headers.pop("host")  # o requests põe o Host sozinho (mesmo valor)
        return self.s.request(method, f"https://{self.host}{path}", headers=headers, data=data, timeout=timeout)

    # ---------- operações ----------
    def upload(self, local: Path, key: str, content_type: str | None = None, cache_control: str = CACHE_LONG) -> str:
        size = local.stat().st_size
        if size > MAX_SINGLE_PUT:
            raise RuntimeError(f"Arquivo de {size / 1e9:.1f} GB passa do limite de 5 GB por envio no R2.")
        ctype = content_type or mimetypes.guess_type(local.name)[0] or "application/octet-stream"
        extra = {"content-type": ctype, "cache-control": cache_control, "content-length": str(size)}
        with open(local, "rb") as f:
            r = self._request("PUT", key, extra, _file_sha256(local), data=f)
        if r.status_code >= 300:
            raise RuntimeError(f"R2 PUT {key} → {r.status_code}: {r.text[:500]}")
        return self.public(key)

    def head(self, key: str) -> int | None:
        """Tamanho do objeto no bucket, ou None se não existir."""
        r = self._request("HEAD", key, timeout=60)
        if r.status_code == 404:
            return None
        if r.status_code >= 300:
            raise RuntimeError(f"R2 HEAD {key} → {r.status_code}")
        return int(r.headers.get("content-length") or 0)
