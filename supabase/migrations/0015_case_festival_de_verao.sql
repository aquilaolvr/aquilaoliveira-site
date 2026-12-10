-- =====================================================================
-- Festival de Verão 2022–2024 (página com "Portfólio do case").
-- Só atualiza campos que já existem no projeto festival-de-verao. O texto do case fica em lib/cases.ts.
-- =====================================================================
update public.projects set
  title         = 'Festival de Verão 2022–2024',
  client        = '42 Polegadas',
  role          = 'Motion Designer · identidade em movimento, VTs para TV e trilha',
  year          = '2022 a 2024',
  video_url     = coalesce(video_url, 'https://youtu.be/wMTaD1atoTQ'),
  ficha_tecnica = 'Produtora: 42 Polegadas' || chr(10) || 'Motion Designer: Áquila Oliveira' || chr(10) || 'Edições: 2022, 2023 e 2024',
  marca_id      = coalesce((select id from public.marcas where lower(nome) = '42 polegadas'), marca_id)
where slug = 'festival-de-verao';
