-- =====================================================================
-- Mídias do projeto: fotos e vídeos de bastidor juntos, na ordem da galeria interna.
--   midias = [{"tipo":"foto"|"video","url":"…","poster":"…","legenda":"…","home":true|false}, …]
--   home = a foto também aparece na galeria da home/sobre (o resto fica só dentro do projeto).
-- projects.stills continua existindo (= as fotos de midias) para o que já usa a lista antiga.
-- Pode rodar mais de uma vez.
-- =====================================================================
alter table public.projects add column if not exists midias jsonb not null default '[]'::jsonb;
grant select (midias) on public.projects to anon, authenticated;

-- projetos que já têm fotos: viram mídias, com as 2 primeiras na home (como era antes)
update public.projects p
   set midias = (select coalesce(jsonb_agg(jsonb_build_object('tipo', 'foto', 'url', s.url, 'home', s.n <= 2) order by s.n), '[]'::jsonb)
                   from unnest(p.stills) with ordinality as s(url, n))
 where jsonb_array_length(p.midias) = 0 and coalesce(array_length(p.stills, 1), 0) > 0;
