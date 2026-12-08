-- =====================================================================
-- Tarefa 3B: página de edição do projeto.
-- 1) ficha_tecnica: texto livre (uma linha por item, ex.: "Direção: Áquila").
-- 2) Guarda o nome original do Notion dentro de dados_base (só leitura no painel).
-- Rode UMA vez, antes de editar títulos no painel. Não apaga nada.
-- =====================================================================

alter table public.projects add column if not exists ficha_tecnica text;

-- O site público passa a poder ler só esta coluna nova (linhas continuam só as publicadas, pela RLS).
grant select (ficha_tecnica) on public.projects to anon, authenticated;

-- Nome original do Notion: copia o título atual dos projetos importados, só se ainda não foi guardado.
update public.projects
   set dados_base = dados_base || jsonb_build_object('titulo_original', title)
 where source = 'notion' and title is not null and not (dados_base ? 'titulo_original');
