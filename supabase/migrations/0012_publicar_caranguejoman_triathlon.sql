-- Publica os dois trabalhos do portfólio 2026 que já têm fotos.
update public.projects set status = 'publicado', featured = true, published_at = coalesce(published_at, now())
where slug in ('caranguejoman', 'circuito-brasileiro-de-triathlon-ilheus');
