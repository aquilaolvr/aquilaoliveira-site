-- =====================================================================
-- Tarefa 2: aprovação de operadores pelo painel.
-- Quem pede "Primeiro acesso" entra aqui como 'pendente' e só acessa o painel
-- depois que o dono (OWNER_EMAILS) aprova em /admin/operadores.
-- RLS ligado e SEM políticas: só o servidor (service role) lê e escreve.
-- =====================================================================

create table if not exists public.operators (
  email         text primary key check (email = lower(email) and length(email) <= 254),
  status        text not null default 'pendente' check (status in ('pendente', 'aprovado', 'bloqueado')),
  aprovado_por  text,
  criado_em     timestamptz not null default now()
);

alter table public.operators enable row level security;
revoke all on public.operators from anon, authenticated;
