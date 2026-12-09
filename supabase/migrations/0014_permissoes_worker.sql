-- =====================================================================
-- Conserta "permission denied for function requeue_stale_jobs" no worker (GitHub Actions).
-- Mesmo caso da 0011: nos projetos novos do Supabase a chave secreta (service_role)
-- não ganha permissão sozinha. Aqui ela ganha acesso às funções e tabelas que o worker usa.
-- Visitante (anon) continua sem acesso. Pode rodar mais de uma vez.
-- =====================================================================

grant execute on function public.enqueue_frameio_file(text, text, text) to service_role;
grant execute on function public.claim_job() to service_role;
grant execute on function public.requeue_stale_jobs(integer) to service_role;

grant select, insert, update, delete on public.projects       to service_role;
grant select, insert, update, delete on public.jobs           to service_role;
grant select, insert, update, delete on public.job_logs       to service_role;
grant select, insert, update, delete on public.frameio_auth   to service_role;
grant select, insert, update, delete on public.instagram_seen to service_role;
grant usage, select on all sequences in schema public to service_role;
