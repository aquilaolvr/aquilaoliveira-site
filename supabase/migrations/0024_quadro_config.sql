-- =====================================================================
-- Planilha do quadro (/admin/planilha): quais campos são obrigatórios (vermelho quando faltam).
-- Uma linha só. Sem a linha, valem os obrigatórios padrão do código.
-- =====================================================================
create table if not exists public.quadro_config (
  id           int primary key default 1 check (id = 1),
  obrigatorios text[] not null,
  atualizado_em timestamptz not null default now()
);
alter table public.quadro_config enable row level security;
