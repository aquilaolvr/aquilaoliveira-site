-- =====================================================================
-- Quadro de status: observação fixa de cada projeto + conversa (comentários) da equipe.
-- Só o painel (service role) lê e escreve: RLS ligado e nenhuma policy pública.
-- Pode rodar mais de uma vez.
-- =====================================================================
alter table public.projects add column if not exists observacao text;

create table if not exists public.projeto_comentarios (
  id          bigint generated always as identity primary key,
  project_id  uuid not null references public.projects(id) on delete cascade,
  autor       text not null,
  texto       text not null check (char_length(texto) between 1 and 1000),
  criado_em   timestamptz not null default now()
);
create index if not exists projeto_comentarios_projeto on public.projeto_comentarios (project_id, criado_em desc);
alter table public.projeto_comentarios enable row level security;
