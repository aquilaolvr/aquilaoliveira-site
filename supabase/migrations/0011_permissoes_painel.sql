-- =====================================================================
-- Conserta "permission denied for table marcas" no painel.
-- Nos projetos novos do Supabase, tabela criada pelo SQL Editor não ganha mais
-- permissão automática para a chave secreta (service_role), que é a que o painel usa.
-- Aqui ela ganha acesso às tabelas novas. O visitante (anon) continua sem acesso,
-- e a RLS continua ligada. Pode rodar mais de uma vez.
-- =====================================================================

grant select, insert, update, delete on public.marcas    to service_role;
grant select, insert, update, delete on public.operators to service_role;
