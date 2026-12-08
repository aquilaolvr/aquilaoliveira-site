-- =====================================================================
-- Aprovação de operadores pelo painel (/admin/operadores)
-- pendente  = pediu "Primeiro acesso", ainda não entra
-- aprovado  = entra
-- bloqueado = não entra (vale mesmo se o e-mail estiver em ADMIN_EMAILS)
-- Dono (OWNER_EMAILS) e ADMIN_EMAILS não precisam de linha aqui.
-- =====================================================================

create table if not exists public.operators (
  email        text primary key check (email = lower(email) and length(email) <= 254),
  status       text not null default 'pendente' check (status in ('pendente', 'aprovado', 'bloqueado')),
  aprovado_por text,
  criado_em    timestamptz not null default now()
);

create index if not exists operators_status_idx on public.operators (status, criado_em desc);

-- RLS ligada e SEM políticas: só o service role (servidor do painel) lê e grava.
alter table public.operators enable row level security;
revoke all on public.operators from anon, authenticated;
