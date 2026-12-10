-- =====================================================================
-- Traz de volta para o site os 40 projetos do portfólio antigo que já têm capa
-- (viraram rascunho no commit "Publica só os 7 trabalhos com imagem real").
-- As capas são as antigas, em baixa qualidade: troque no painel aos poucos.
-- Só muda o status. Pode rodar mais de uma vez. Para desfazer, troque 'publicado' por 'rascunho'.
-- =====================================================================
update public.projects
   set status = 'publicado', published_at = coalesce(published_at, now())
 where status = 'rascunho'
   and cover_url is not null
   and slug in (
  'resenha-ge',
  'vem-carnaval',
  'parangole',
  'e-o-tchan',
  'xandy-harmonia',
  'filhos-de-jorge',
  'delacruz',
  'igor-kannario',
  'beyonce-renaissance',
  'budweiser-afropunk',
  'as-minas-seda',
  'bloco-da-anitta',
  'buteco-gusttavo-lima',
  'uniftc-mega-revisao',
  'sony-bday',
  'petrobahia',
  'tv-globo',
  'devassa',
  'gotemburgo-volvo',
  'belov-engenharia',
  'mamma-jamma',
  'uniftc',
  'unex',
  'professora-profissao-dignidade',
  'koko-banda-lordao',
  'dulce-80-anos',
  'petrobahia-documentario',
  'governo-federal-carnaval-2026',
  'feira-agricultura-familiar',
  'conepir-2025',
  'secult-ba',
  'governo-da-bahia',
  'hilton-coelho-e-hamilton-assis-2026',
  'canal-da-resistencia',
  'mandato-hamilton-assis',
  'hamilton-assis-2024',
  'hilton-coelho-2022',
  'coletiva-guerreiras-2020',
  'hilton-coelho-2018',
  'ascom-hilton-coelho-alba'
);

-- confere: quantos estão no ar agora, por frente
select category, count(*) from public.projects where status = 'publicado' group by category order by category;
