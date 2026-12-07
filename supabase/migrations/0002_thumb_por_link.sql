-- =====================================================================
-- Thumb automática a partir de um link de vídeo colado no admin
-- (YouTube, Vimeo, Google Drive, Dropbox, link direto .mp4 …)
-- =====================================================================

-- Novo tipo de trabalho na fila: "link" (baixa pelo link, gera thumb, completa dados)
alter table public.jobs drop constraint if exists jobs_kind_check;
alter table public.jobs add constraint jobs_kind_check check (kind in ('ingest', 'thumb', 'suggest', 'link'));

-- De onde veio o vídeo usado na thumb (para o admin mostrar e para "Gerar nova thumb")
alter table public.projects add column if not exists thumb_source_url text;
alter table public.projects add column if not exists link_info jsonb not null default '{}';  -- título, canal, data e números públicos do link

-- Só um trabalho de link por projeto na fila por vez
create unique index if not exists jobs_one_link_pending
  on public.jobs (project_id) where kind in ('link', 'thumb') and status in ('pendente', 'rodando');
