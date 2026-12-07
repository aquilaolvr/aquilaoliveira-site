-- =====================================================================
-- Importação de posts do Instagram como rascunhos de projeto
-- (worker/instagram.py — o operador revisa e publica no painel)
-- =====================================================================

alter table public.projects add column if not exists instagram_media_id text unique;
alter table public.projects add column if not exists instagram_permalink text;

-- Posts já avaliados (projeto ou não), para não reclassificar a cada rodada
create table if not exists public.instagram_seen (
  media_id    text primary key,
  is_project  boolean not null,
  permalink   text,
  checked_at  timestamptz not null default now()
);
alter table public.instagram_seen enable row level security;  -- sem políticas: só o service role (worker) lê e grava
