-- =====================================================================
-- Projeto novo: Bem Bolado Brasil × Pizzaria Dilaura — teaser "Pizza Bem Bolado" (Dia da Pizza).
-- Cliente Bem Bolado Brasil · agência Thoth. Entra como RASCUNHO (falta vídeo e capa).
-- Só usa campos que já existem. Pode rodar mais de uma vez (não duplica).
-- =====================================================================

insert into public.marcas (nome, tipo, mostrar_no_site)
select 'Bem Bolado Brasil', 'marca', true
where not exists (select 1 from public.marcas where lower(nome) in ('bem bolado brasil', 'bem bolado'));

insert into public.marcas (nome, tipo, mostrar_no_site)
select 'Thoth', 'agencia', true
where not exists (select 1 from public.marcas where lower(nome) = 'thoth');
update public.marcas set tipo = 'agencia' where lower(nome) = 'thoth';

insert into public.projects (slug, title, client, category, subgroup, description, ficha_tecnica, status, source, marca_id, agencia_id)
select
  'bem-bolado-pizzaria-dilaura',
  'Bem Bolado × Pizzaria Dilaura · Pizza Bem Bolado',
  'Bem Bolado Brasil',
  'publicidade',
  'marcas',
  'Teaser da Pizza Bem Bolado, parceria da Bem Bolado Brasil com a Pizzaria Dilaura para o Dia da Pizza.' || chr(10) || chr(10) ||
  'No vídeo, a vovó só quer saber de bolar: uma esquete de humor em formato vertical, feita para as redes.',
  'Cliente: Bem Bolado Brasil' || chr(10) || 'Parceria: Pizzaria Dilaura' || chr(10) || 'Agência: Thoth',
  'rascunho',
  'manual',
  (select id from public.marcas where lower(nome) in ('bem bolado brasil', 'bem bolado') order by criado_em limit 1),
  (select id from public.marcas where lower(nome) = 'thoth' limit 1)
where not exists (select 1 from public.projects where slug = 'bem-bolado-pizzaria-dilaura');

-- link do post no Instagram (projeto final)
update public.projects
   set video_url = 'https://www.instagram.com/p/DcZSbC-JbqV/', results = results || '{"fonte": "Instagram"}'::jsonb
 where slug = 'bem-bolado-pizzaria-dilaura' and video_url is null;
