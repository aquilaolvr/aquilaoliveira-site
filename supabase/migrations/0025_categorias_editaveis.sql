-- =====================================================================
-- Categorias editáveis no painel (/admin/categorias) + categorias marcadas à mão por projeto (planilha).
--   tipo 'categoria' = tipo de trabalho · tipo 'setor' = área. ordem = ranking de exibição.
--   palavras = palavras-chave que colocam o projeto na categoria automaticamente.
-- Pode rodar mais de uma vez (não sobrescreve o que você já editou).
-- =====================================================================
create table if not exists public.categorias (
  id        bigint generated always as identity primary key,
  slug      text not null unique,
  nome      text not null,
  tipo      text not null default 'categoria' check (tipo in ('categoria', 'setor')),
  ordem     int not null default 100,
  palavras  text[] not null default '{}',
  visivel   boolean not null default true,
  criado_em timestamptz not null default now()
);
alter table public.categorias enable row level security;
drop policy if exists "categorias visíveis são públicas" on public.categorias;
create policy "categorias visíveis são públicas" on public.categorias for select using (visivel);
grant select on public.categorias to anon, authenticated;

-- categorias marcadas à mão em cada projeto (vazio = automático pelas palavras-chave)
alter table public.projects add column if not exists categorias text[];
grant select (categorias) on public.projects to anon, authenticated;

insert into public.categorias (slug, nome, tipo, ordem, palavras) values
  ('videoclipe', 'Videoclipes', 'categoria', 10, array['videoclipe','grupo-clipe']::text[]),
  ('aftermovie', 'Aftermovies', 'categoria', 20, array['aftermovie','pos-evento','videos de cada dia','video de cada dia']::text[]),
  ('cobertura', 'Cobertura de eventos', 'categoria', 30, array['cobertura','tempo real','real time','mesmo dia','videos de palco','grupo-cobertura']::text[]),
  ('publicidade-institucional', 'Publicidade e institucional', 'categoria', 40, array['institucional','conteudo de marca','comercial','grupo-marcas']::text[]),
  ('tv', 'Televisão', 'categoria', 50, array['tv aberta','materias para tv','vts de','vts para','grupo-televisao']::text[]),
  ('projecao', 'Projeção mapeada', 'categoria', 60, array['projecao','mapead','vj','telas de','cenografia']::text[]),
  ('documentario', 'Documentários', 'categoria', 70, array['documentar','grupo-doc']::text[]),
  ('comunicacao-politica', 'Comunicação política', 'categoria', 80, array['frente-politica','grupo-politica']::text[]),
  ('setor-publico', 'Setor público', 'categoria', 90, array['grupo-publico']::text[]),
  ('motion', 'Motion design', 'categoria', 100, array['animacao','motion','identidade em movimento']::text[]),
  ('musica', 'Música', 'setor', 110, array['grupo-clipe','show','festival','carnaval','afropunk','samba','banda','ludmilla','iza','criolo','sony music','beyonc']::text[]),
  ('cultura', 'Cultura', 'setor', 120, array['cultur','literari','literatura','cortejo','independencia','identidade','carnaval','afropunk','negra','olodum']::text[]),
  ('arte', 'Arte', 'setor', 130, array['arte','artes','artistic','cenografia','projecao','mapead','exposic','visual']::text[]),
  ('esporte', 'Esporte', 'setor', 140, array['esporte','triathlon','resenha ge','futebol','atleta']::text[]),
  ('setor-publicidade', 'Publicidade', 'setor', 150, array['grupo-marcas','budweiser','seda','devassa','chatgpt','comercial','conteudo de marca']::text[]),
  ('governo', 'Governo e política', 'setor', 160, array['frente-politica','grupo-publico','governo','secretaria','camara','assembleia','mandato']::text[]),
  ('educacao', 'Educação', 'setor', 170, array['escola','educa','uniftc','sesi','salesiano','unex','professora','universit']::text[])
on conflict (slug) do nothing;
