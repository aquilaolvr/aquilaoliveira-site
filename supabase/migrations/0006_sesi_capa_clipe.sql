-- SESI Escola de Heróis 2026: capa nova, clipe com corte seco (thumb animada) e fotos estabilizadas.
update public.projects set
  cover_url = '/media/images/projetos/sesi-capa.webp',
  clip_mp4_url = '/media/video/sesi-escola-de-herois.mp4',
  clip_webm_url = '/media/video/sesi-escola-de-herois.webm',
  stills = array['/media/images/projetos/sesi-01.webp','/media/images/projetos/sesi-02.webp','/media/images/projetos/sesi-03.webp','/media/images/projetos/sesi-04.webp','/media/images/projetos/sesi-05.webp','/media/images/projetos/sesi-06.webp','/media/images/projetos/sesi-palco.webp','/media/images/projetos/sesi-elenco.webp','/media/images/projetos/sesi-ato2.webp','/media/images/projetos/sesi-ato3.webp']::text[]
where slug = 'sesi-escola-de-herois-2026';
