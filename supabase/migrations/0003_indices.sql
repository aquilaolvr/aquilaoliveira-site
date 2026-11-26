-- Índices para as consultas mais comuns (site público, painel e fila do worker)
create index if not exists projects_published_idx on public.projects (sort_order) where status = 'publicado';
create index if not exists projects_updated_idx   on public.projects (updated_at desc);
create index if not exists jobs_frameio_file_idx  on public.jobs (frameio_file_id) where frameio_file_id is not null;
create index if not exists jobs_project_idx       on public.jobs (project_id, status);
