"""Migração da mídia para o Cloudflare R2 (media.aquilaoliveira.com).

Por padrão é SÓ SIMULAÇÃO (dry-run): mostra o que faria e não envia nem altera nada.

    python scripts/migrate-media-r2.py                 # simulação
    python scripts/migrate-media-r2.py --executar      # copia para o R2 e reescreve as URLs no banco
    python scripts/migrate-media-r2.py --executar --repo   # … e também nos dados de exemplo do repositório
    python scripts/migrate-media-r2.py --reverter migracao-r2-AAAAMMDD-HHMMSS.json   # desfaz a troca no banco

O que faz:
  1. public/media/<caminho>            → R2 <bucket>/site/<caminho>
  2. Supabase Storage <bucket>/<caminho> → R2 <bucket>/<caminho>   (projects/, projetos/, galeria/, marcas/…)
     Arquivo que já está no R2 com o mesmo tamanho é pulado (pode rodar de novo sem duplicar).
  3. Banco: troca as URLs antigas pelas novas em projects (todas as colunas de texto e listas, ex.: cover_url,
     clip_mp4_url, clip_webm_url, clip_v_*, stills), fotos.url e marcas.logo_url. Só troca quando o arquivo
     está no R2. Antes de alterar, grava migracao-r2-<data>.json com os valores antigos (para --reverter).
  4. --repo: reescreve "/media/…" em lib/seed-projects.json e supabase/seed.sql.

Variáveis (lidas do ambiente ou de .env.local na raiz do projeto):
  SUPABASE_URL (ou NEXT_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, SUPABASE_BUCKET (padrão media),
  R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET (padrão aquila-media),
  MEDIA_PUBLIC_URL (padrão https://media.aquilaoliveira.com)

Não apaga nada: public/media e o bucket do Supabase ficam como estão até você conferir o site.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOCAL_MEDIA = ROOT / "public" / "media"
REPO_FILES = [ROOT / "lib" / "seed-projects.json", ROOT / "supabase" / "seed.sql"]
TABLES = {"projects": None, "fotos": ["url"], "marcas": ["logo_url"]}   # None = todas as colunas de texto
CTYPES = {".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif",
          ".svg": "image/svg+xml", ".avif": "image/avif", ".mp4": "video/mp4", ".webm": "video/webm", ".mov": "video/quicktime",
          ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".ogg": "audio/ogg", ".wav": "audio/wav", ".pdf": "application/pdf",
          ".json": "application/json", ".vtt": "text/vtt"}


def load_env_file():
    f = ROOT / ".env.local"
    if not f.exists():
        return
    for line in f.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$", line)
        if m and m.group(1) not in os.environ:
            v = re.sub(r"\s+#.*$", "", m.group(2)).strip().strip('"').strip("'")
            if v:
                os.environ[m.group(1)] = v


load_env_file()
sys.path.insert(0, str(ROOT))
from worker import config  # noqa: E402  (lê as variáveis já carregadas)
from worker.storage import R2, r2_configured  # noqa: E402

import requests  # noqa: E402


def human(n: float) -> str:
    for u in ("B", "KB", "MB", "GB"):
        if n < 1024 or u == "GB":
            return f"{n:.0f} {u}" if u in ("B", "KB") else f"{n:.1f} {u}"
        n /= 1024
    return f"{n} B"


def ctype(name: str) -> str:
    return CTYPES.get(Path(name).suffix.lower(), "application/octet-stream")


class Migracao:
    def __init__(self, executar: bool):
        self.executar = executar
        self.r2 = R2() if r2_configured() else None
        self.media = config.MEDIA_PUBLIC_URL
        self.sb_url = config.SUPABASE_URL
        self.sb_key = config.SUPABASE_KEY
        self.sb_bucket = config.BUCKET
        self.sb = requests.Session()
        if self.sb_key:
            self.sb.headers.update({"apikey": self.sb_key, "Authorization": f"Bearer {self.sb_key}"})
        self.no_r2: set[str] = set()       # chaves que estão (ou estarão) no R2
        self.stats = {"enviados": 0, "pulados": 0, "bytes": 0, "falhas": 0}
        if executar and not self.r2:
            sys.exit("Para --executar, configure R2_ACCOUNT_ID, R2_ACCESS_KEY_ID e R2_SECRET_ACCESS_KEY (veja docs/GUIA-CLOUDFLARE-R2.md).")

    # ---------- cópia ----------
    def _copy(self, key: str, size: int, put):
        existing = self.r2.head(key) if self.r2 else None
        if existing is not None and existing == size:
            self.stats["pulados"] += 1
            self.no_r2.add(key)
            return
        if not self.executar:
            self.stats["enviados"] += 1
            self.stats["bytes"] += size
            self.no_r2.add(key)
            return
        try:
            put()
            self.stats["enviados"] += 1
            self.stats["bytes"] += size
            self.no_r2.add(key)
            print(f"  ↑ {key} ({human(size)})")
        except Exception as e:  # segue com os outros; a URL deste fica como estava
            self.stats["falhas"] += 1
            print(f"  ✗ {key}: {e}")

    def copy_local(self):
        if not LOCAL_MEDIA.exists():
            print("public/media não existe (já removida?) — pulando os arquivos locais.")
            return
        files = sorted(p for p in LOCAL_MEDIA.rglob("*") if p.is_file())
        print(f"\n[1] public/media → R2 site/: {len(files)} arquivos, {human(sum(p.stat().st_size for p in files))}")
        for p in files:
            key = "site/" + p.relative_to(LOCAL_MEDIA).as_posix()
            self._copy(key, p.stat().st_size, lambda p=p, key=key: self.r2.upload(p, key, ctype(p.name)))

    def _list_bucket(self, prefix: str = "") -> list[tuple[str, int]]:
        out, offset = [], 0
        while True:
            r = self.sb.post(f"{self.sb_url}/storage/v1/object/list/{self.sb_bucket}",
                             json={"prefix": prefix, "limit": 1000, "offset": offset, "sortBy": {"column": "name", "order": "asc"}},
                             timeout=60)
            if r.status_code >= 400:
                raise RuntimeError(f"Supabase list {prefix!r} → {r.status_code}: {r.text[:300]}")
            items = r.json()
            for it in items:
                path = f"{prefix}{it['name']}"
                if it.get("id") is None:                       # pasta
                    out += self._list_bucket(path + "/")
                elif it["name"] != ".emptyFolderPlaceholder":
                    out.append((path, int((it.get("metadata") or {}).get("size") or 0)))
            if len(items) < 1000:
                return out
            offset += 1000

    def copy_bucket(self):
        if not (self.sb_url and self.sb_key):
            print("\n[2] Supabase não configurado (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY) — pulando o bucket.")
            return
        objs = self._list_bucket()
        print(f"\n[2] Supabase Storage {self.sb_bucket}/ → R2: {len(objs)} arquivos, {human(sum(s for _, s in objs))}")

        def put(path: str):
            with tempfile.TemporaryDirectory() as d:
                tmp = Path(d) / Path(path).name
                with self.sb.get(f"{self.sb_url}/storage/v1/object/{self.sb_bucket}/{path}", stream=True, timeout=600) as r:
                    if r.status_code >= 400:
                        raise RuntimeError(f"download → {r.status_code}")
                    with open(tmp, "wb") as f:
                        for chunk in r.iter_content(1 << 20):
                            f.write(chunk)
                self.r2.upload(tmp, path, ctype(path))

        for path, size in objs:
            self._copy(path, size, lambda path=path: put(path))

    # ---------- URLs ----------
    def new_url(self, url: str) -> str | None:
        """URL nova no R2, ou None se não for nossa / o arquivo não estiver no R2."""
        if url.startswith("/media/"):
            key = "site/" + url[len("/media/"):]
        else:
            pref = f"{self.sb_url}/storage/v1/object/public/{self.sb_bucket}/" if self.sb_url else None
            if not pref or not url.startswith(pref):
                return None
            key = url[len(pref):].split("?")[0]
        if key not in self.no_r2:
            print(f"  ! sem arquivo no R2 para {url} — fica como está")
            return None
        return f"{self.media}/{key}"

    def _rewrite_value(self, v):
        if isinstance(v, str):
            n = self.new_url(v)
            return n if n else v
        if isinstance(v, list) and all(isinstance(x, str) for x in v):
            return [self._rewrite_value(x) for x in v]
        return v

    def rewrite_db(self) -> list[dict]:
        if not (self.sb_url and self.sb_key):
            print("\n[3] Supabase não configurado — pulando o banco.")
            return []
        from worker.db import Supabase
        db = Supabase()
        changes = []
        print("\n[3] Banco: URLs a trocar")
        for table, cols in TABLES.items():
            try:
                rows = db.select(table)
            except RuntimeError as e:
                print(f"  ({table}: {e.__class__.__name__} — tabela ausente? pulando)")
                continue
            n = 0
            for row in rows:
                patch, old = {}, {}
                for k, v in row.items():
                    if k == "id" or (cols is not None and k not in cols):
                        continue
                    nv = self._rewrite_value(v)
                    if nv != v:
                        patch[k], old[k] = nv, v
                if patch:
                    n += 1
                    changes.append({"table": table, "id": row["id"], "old": old, "new": patch})
                    label = row.get("slug") or row.get("nome") or row["id"]
                    print(f"  {table} {label}: {', '.join(patch)}")
            print(f"  → {table}: {n} linha(s)")
        if self.executar and changes:
            backup = ROOT / f"migracao-r2-{dt.datetime.now():%Y%m%d-%H%M%S}.json"
            backup.write_text(json.dumps(changes, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"  valores antigos salvos em {backup.name} (para --reverter)")
            for c in changes:
                db.update(c["table"], c["new"], id=c["id"])
            print(f"  ✓ {len(changes)} linha(s) atualizadas")
        return changes

    def rewrite_repo(self):
        print("\n[4] Dados de exemplo do repositório")
        pat = re.compile(r"/media/[^\s\"',)\]]+")
        for f in REPO_FILES:
            s = f.read_text(encoding="utf-8")
            found = set(pat.findall(s))
            ok = {u: self.new_url(u) for u in found}
            ok = {u: n for u, n in ok.items() if n}
            print(f"  {f.relative_to(ROOT)}: {len(ok)} de {len(found)} endereço(s)")
            if self.executar and ok:
                s = pat.sub(lambda m: ok.get(m.group(0), m.group(0)), s)
                f.write_text(s, encoding="utf-8")


def reverter(path: str):
    from worker.db import Supabase
    db = Supabase()
    changes = json.loads(Path(path).read_text(encoding="utf-8"))
    for c in changes:
        db.update(c["table"], c["old"], id=c["id"])
    print(f"✓ {len(changes)} linha(s) voltaram às URLs antigas.")


def main():
    for stream in (sys.stdout, sys.stderr):   # console do Windows: acentos e setas sem erro
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except AttributeError:
            pass
    ap = argparse.ArgumentParser(description="Migra a mídia para o Cloudflare R2 (padrão: só simulação).")
    ap.add_argument("--executar", action="store_true", help="faz de verdade (sem isto, só mostra o que faria)")
    ap.add_argument("--repo", action="store_true", help="também reescreve lib/seed-projects.json e supabase/seed.sql")
    ap.add_argument("--sem-local", action="store_true", help="não copia public/media")
    ap.add_argument("--sem-bucket", action="store_true", help="não copia o bucket do Supabase")
    ap.add_argument("--sem-banco", action="store_true", help="não mexe no banco")
    ap.add_argument("--reverter", metavar="ARQUIVO.json", help="desfaz a troca de URLs no banco usando o backup")
    a = ap.parse_args()
    if a.reverter:
        return reverter(a.reverter)

    m = Migracao(a.executar)
    print("=== MIGRAÇÃO PARA O R2 —", "EXECUTANDO" if a.executar else "SIMULAÇÃO (nada será enviado nem alterado)", "===")
    print(f"destino: {m.r2.bucket if m.r2 else config.R2_BUCKET} → {m.media}"
          + ("" if m.r2 else "  (R2 sem credenciais: a simulação supõe que nada está lá ainda)"))
    if not a.sem_local:
        m.copy_local()
    elif LOCAL_MEDIA.exists():   # mesmo sem copiar, considera o que já está no R2 para trocar as URLs
        for p in LOCAL_MEDIA.rglob("*"):
            key = "site/" + p.relative_to(LOCAL_MEDIA).as_posix()
            if p.is_file() and (not m.r2 or m.r2.head(key) is not None):
                m.no_r2.add(key)
    if not a.sem_bucket:
        m.copy_bucket()
    s = m.stats
    print(f"\nArquivos: {s['enviados']} {'enviados' if a.executar else 'a enviar'} ({human(s['bytes'])}), "
          f"{s['pulados']} já no R2, {s['falhas']} falha(s)")
    if not a.sem_banco:
        m.rewrite_db()
    if a.repo:
        m.rewrite_repo()
    if not a.executar:
        print("\nSimulação concluída. Para fazer de verdade: python scripts/migrate-media-r2.py --executar")
    elif s["falhas"]:
        print("\nAlgumas cópias falharam: rode de novo (o que já subiu é pulado).")


if __name__ == "__main__":
    main()
