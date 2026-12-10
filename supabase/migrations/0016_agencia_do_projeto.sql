-- =====================================================================
-- Agência/produtora de cada projeto (aponta para a tabela marcas, tipo 'agencia').
-- O cliente continua em projects.client (texto) + projects.marca_id.
-- Não apaga nada. Pode rodar mais de uma vez.
-- =====================================================================
alter table public.projects add column if not exists agencia_id uuid references public.marcas (id) on delete set null;
create index if not exists projects_agencia_idx on public.projects (agencia_id);
grant select, insert, update, delete on public.projects to service_role;
grant select, insert, update, delete on public.marcas to service_role;
