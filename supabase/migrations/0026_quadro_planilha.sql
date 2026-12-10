-- =====================================================================
-- Quadro em formato de planilha (/admin/quadro):
--   projects.quadro_status → valor escolhido à mão em cada coluna ({"thumb":"parcial","post":"ok",…});
--                            coluna sem valor = automático (calculado pelos dados do projeto)
--   projects.quadro_ordem  → ordem das linhas no quadro (não mexe na ordem do site)
--   quadro_config.extras   → colunas extras criadas no painel (só manuais, ex.: "Legenda", "Aprovação do cliente")
-- Pode rodar mais de uma vez.
-- =====================================================================
alter table public.projects add column if not exists quadro_status jsonb not null default '{}'::jsonb;
alter table public.projects add column if not exists quadro_ordem int;
create table if not exists public.quadro_config (
  id int primary key default 1 check (id = 1),
  obrigatorios text[] not null default array['titulo','thumb','descricao','conteudo','cliente','categoria'],
  atualizado_em timestamptz not null default now()
);
alter table public.quadro_config enable row level security;
alter table public.quadro_config add column if not exists extras text[] not null default '{}';
