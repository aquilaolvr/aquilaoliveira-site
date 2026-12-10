-- =====================================================================
-- Põe na fila a thumb animada de todo projeto que tem link de vídeo mas ainda não tem clipe
-- (projetos criados por SQL, como Disney+ e Bem Bolado, não entram na fila sozinhos).
-- Não duplica pedido que já esteja na fila. Pode rodar mais de uma vez.
-- =====================================================================
insert into public.jobs (project_id, kind, payload)
select p.id, 'link', jsonb_build_object('url', coalesce(p.thumb_source_url, p.video_url), 'requested_by', 'sql 0020')
  from public.projects p
 where coalesce(p.thumb_source_url, p.video_url) is not null
   and p.clip_mp4_url is null
   and p.frameio_file_id is null
   and p.status in ('rascunho', 'publicado')
   and not exists (select 1 from public.jobs j where j.project_id = p.id and j.kind in ('link', 'thumb') and j.status in ('pendente', 'rodando'));

-- mostra quantos entraram na fila
select count(*) as na_fila from public.jobs where status = 'pendente';
