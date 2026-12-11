-- =====================================================================
-- Orientação do vídeo do projeto (vertical ou horizontal), preservada como veio.
--   orientation        'v' = vertical, 'h' = horizontal (null = ainda não detectada)
--   orientation_manual true = escolhida à mão no painel: o worker nunca sobrescreve
--   video_width/height tamanho de exibição do vídeo de origem, lido pelo worker (ffprobe, já com a rotação)
-- O worker gera thumb e capa na proporção original (sem recortar para 16:9) e grava a orientação detectada
-- quando ninguém escolheu à mão. Projetos antigos ficam com null até a próxima "Gerar nova thumb".
-- Pode rodar mais de uma vez.
-- =====================================================================
alter table public.projects add column if not exists orientation text;
alter table public.projects add column if not exists orientation_manual boolean not null default false;
alter table public.projects add column if not exists video_width integer;
alter table public.projects add column if not exists video_height integer;

do $$ begin
  alter table public.projects add constraint projects_orientation_chk check (orientation is null or orientation in ('h', 'v'));
exception when duplicate_object then null; end $$;

-- o site público vai precisar saber a orientação para exibir cada vídeo no formato certo
grant select (orientation) on public.projects to anon, authenticated;
