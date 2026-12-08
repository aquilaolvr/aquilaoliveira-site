-- Página do projeto: texto em parágrafos e ficha técnica (fotos = stills e vídeo final = video_url, que já existiam).
alter table public.projects add column if not exists page_text text;
alter table public.projects add column if not exists ficha jsonb not null default '[]'::jsonb;

-- O site público lê só colunas liberadas (ver 0005): libera as duas novas.
grant select (page_text, ficha) on public.projects to anon, authenticated;
