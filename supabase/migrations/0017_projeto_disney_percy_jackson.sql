-- =====================================================================
-- Projeto novo: Disney+ Brasil · Percy Jackson — captação de imagens em Salvador.
-- Entra como RASCUNHO (falta a capa). Depois: abrir no painel → "Gerar thumb automática" → Publicar.
-- Só usa campos que já existem. Pode rodar mais de uma vez (não duplica).
-- =====================================================================

-- marca Disney+ (o logo você baixa em Painel → Marcas → link → Baixar)
insert into public.marcas (nome, site, tipo, mostrar_no_site)
select 'Disney+', 'disneyplus.com', 'marca', true
where not exists (select 1 from public.marcas where lower(nome) in ('disney+', 'disney plus', 'disney+ brasil'));

insert into public.projects (slug, title, client, category, subgroup, role, description, ficha_tecnica, video_url, results, status, source, marca_id)
select
  'disney-plus-percy-jackson-salvador',
  'Disney+ · Percy Jackson em Salvador',
  'Disney+ Brasil',
  'publicidade',
  'marcas',
  'Direção de fotografia · Operação de câmera',
  'Captação de imagens em Salvador para a ação de pré-lançamento de Percy Jackson no Disney+ Brasil.' || chr(10) || chr(10) ||
  'Assinei a direção de fotografia e operei a câmera, registrando a cidade nas imagens entregues para a divulgação da série.',
  'Cliente: Disney+ Brasil' || chr(10) || 'Direção de fotografia: Áquila Oliveira' || chr(10) || 'Operação de câmera: Áquila Oliveira',
  'https://www.instagram.com/p/Df_wCWZj1Xs/',
  '{"fonte": "Instagram"}'::jsonb,
  'rascunho',
  'manual',
  (select id from public.marcas where lower(nome) in ('disney+', 'disney plus', 'disney+ brasil') order by criado_em limit 1)
where not exists (select 1 from public.projects where slug = 'disney-plus-percy-jackson-salvador');
