-- =====================================================================
-- Audiência própria do site: armazena visitas, tempo de permanência e
-- os 8 eventos de comportamento para exibir direto no /admin/dashboard
-- (sub-aba "Acessos do site"), sem depender de site externo nem cookies.
-- Visitante (anon/authenticated) não lê nem grava direto; só o servidor
-- (service_role via POST /api/track e /admin/dashboard) acessa.
-- Pode rodar mais de uma vez com segurança.
-- =====================================================================

create table if not exists public.site_events (
  id          bigserial primary key,
  criado_em   timestamptz not null default now(),
  sessao      text not null,
  evento      text not null,
  pagina      text not null,
  origem      text,
  referrer    text,
  dispositivo text,
  dados       jsonb not null default '{}'::jsonb
);

create index if not exists idx_site_events_criado on public.site_events (criado_em desc);
create index if not exists idx_site_events_evento on public.site_events (evento, criado_em desc);

alter table public.site_events enable row level security;

revoke all on public.site_events from anon, authenticated;
grant select, insert, delete on public.site_events to service_role;
grant usage, select on sequence public.site_events_id_seq to service_role;
