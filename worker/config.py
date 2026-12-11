"""Configuração do worker — tudo vem de variáveis de ambiente (nada de chave no código)."""
import os


def env(name: str, default: str | None = None, required: bool = False) -> str | None:
    v = os.environ.get(name, default)
    if required and not v:
        raise RuntimeError(f"Variável de ambiente obrigatória ausente: {name}")
    return v


def flag(name: str, default: bool = False) -> bool:
    return (os.environ.get(name) or str(default)).strip().lower() in ("1", "true", "yes", "sim")


SUPABASE_URL = (env("SUPABASE_URL") or env("NEXT_PUBLIC_SUPABASE_URL") or "").rstrip("/")
SUPABASE_KEY = env("SUPABASE_SERVICE_ROLE_KEY")
BUCKET = env("SUPABASE_BUCKET", "media")

# Cloudflare R2 (S3). Com as quatro variáveis preenchidas a mídia vai para o R2; sem elas, segue no Supabase Storage.
R2_ACCOUNT_ID = env("R2_ACCOUNT_ID")
R2_ACCESS_KEY_ID = env("R2_ACCESS_KEY_ID")
R2_SECRET_ACCESS_KEY = env("R2_SECRET_ACCESS_KEY")
R2_BUCKET = env("R2_BUCKET", "aquila-media")
MEDIA_PUBLIC_URL = (env("MEDIA_PUBLIC_URL") or "https://media.aquilaoliveira.com").rstrip("/")

FRAMEIO_API = env("FRAMEIO_API_BASE", "https://api.frame.io/v4")
FRAMEIO_AUTH_MODE = env("FRAMEIO_AUTH_MODE", "oauth")
FRAMEIO_CLIENT_ID = env("FRAMEIO_CLIENT_ID")
FRAMEIO_CLIENT_SECRET = env("FRAMEIO_CLIENT_SECRET")
FRAMEIO_SCOPES = env("FRAMEIO_S2S_SCOPES", "openid,AdobeID,frame.s2s.all")
FRAMEIO_ACCOUNT_ID = env("FRAMEIO_ACCOUNT_ID")
FRAMEIO_FOLDER_ID = env("FRAMEIO_FOLDER_ID")
FRAMEIO_DOWNLOAD_PREFERENCE = [s.strip() for s in (env("FRAMEIO_DOWNLOAD_PREFERENCE", "original,high_quality,efficient") or "").split(",") if s.strip()]

POLL_SECONDS = int(env("WORKER_POLL_SECONDS", "20") or 20)
FRAMEIO_POLL = flag("FRAMEIO_POLL")
STORE_FULL_VIDEO = flag("STORE_FULL_VIDEO")
ALLOW_PRIVATE_LINKS = flag("ALLOW_PRIVATE_LINKS")  # só para testes locais
MAX_DOWNLOAD_GB = float(env("MAX_DOWNLOAD_GB", "8") or 8)

INSTAGRAM_API = env("INSTAGRAM_API_BASE", "https://graph.instagram.com/v23.0")
INSTAGRAM_ACCESS_TOKEN = env("INSTAGRAM_ACCESS_TOKEN")      # token de longa duração da conta (Instagram API com login do Instagram)
INSTAGRAM_POLL = flag("INSTAGRAM_POLL")                     # importa posts novos a cada rodada do `once`
INSTAGRAM_LIMIT = int(env("INSTAGRAM_LIMIT", "60") or 60)   # quantos posts recentes olhar por rodada
INSTAGRAM_PROJECT_TAG = env("INSTAGRAM_PROJECT_TAG", "#portfolio")  # sem Claude: só posts com esta hashtag viram projeto

ANTHROPIC_API_KEY = env("ANTHROPIC_API_KEY")
CLAUDE_MODEL = env("CLAUDE_MODEL", "claude-opus-5-5")

# Padrão das thumbs do site: proporção ORIGINAL do vídeo (vertical sai vertical, horizontal sai horizontal,
# nada é recortado), lado maior até 1920 px (sem ampliar vídeo menor), 25 fps, sem áudio.
# Ex.: 1920×1080 → 1920×1080; 1080×1920 → 1080×1920; 4K vertical → 1080×1920. Capa idem (JPG + WebP).
THUMB_LONG, THUMB_FPS = 1920, 25
POSTER_LONG = 1920

# Vídeo completo para o site (Frame.io → R2): um MP4 H.264 só, que toca em qualquer navegador.
# CRF 22 com teto de 8 Mb/s ≈ 2–3 Mb/s em programa de estúdio e 4–6 Mb/s em show (≈ 0,5–1,3 GB a cada 30 min).
WEB_VIDEO_LONG = int(env("WEB_VIDEO_LONG", "1920") or 1920)   # lado maior: 1920 = 1080p horizontal
WEB_VIDEO_CRF = int(env("WEB_VIDEO_CRF", "22") or 22)         # menor = mais qualidade e mais espaço
WEB_VIDEO_PRESET = env("WEB_VIDEO_PRESET", "slow") or "slow"  # "medium" = ~2× mais rápido, ~5–10% maior
WEB_VIDEO_MAXRATE = env("WEB_VIDEO_MAXRATE", "8M") or "8M"
WEB_VIDEO_BUFSIZE = env("WEB_VIDEO_BUFSIZE", "16M") or "16M"
WEB_VIDEO_AUDIO = env("WEB_VIDEO_AUDIO", "160k") or "160k"
SUPABASE_MAX_UPLOAD_MB = int(env("SUPABASE_MAX_UPLOAD_MB", "50") or 50)  # limite do plano grátis por arquivo
