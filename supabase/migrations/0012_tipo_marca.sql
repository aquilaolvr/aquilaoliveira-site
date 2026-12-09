-- =====================================================================
-- Tipo de cada marca, para separar no site (Sobre → "Com quem já trabalhei"):
--   agencia = agências e produtoras (contratantes oficiais) · marca = marcas e instituições · artista
-- Pode rodar mais de uma vez.
-- =====================================================================

alter table public.marcas add column if not exists tipo text not null default 'marca';
alter table public.marcas drop constraint if exists marcas_tipo_check;
alter table public.marcas add constraint marcas_tipo_check check (tipo in ('marca', 'agencia', 'artista'));

-- Agências e produtoras que você indicou (aparecem no site)
update public.marcas set tipo = 'agencia', mostrar_no_site = true where lower(nome) in ('idw', '42 polegadas');

-- Artistas (continuam fora da faixa de logos)
update public.marcas set tipo = 'artista'
 where lower(nome) in ('anitta','ludmilla','xande de pilares','xanddy harmonia','tony salles','parangolé',
                       'olodum','filhos de jorge','dellacruz','delacruz','italo melo','é o tchan',
                       'harmonia do samba','igor kannário');

-- O site passa a ler também as marcas SEM logo (para mostrar só o nome).
-- O visitante lê: nome, logo, status do logo, ordem e tipo — e só das marcadas "mostrar no site".
grant select (nome, logo_url, logo_status, ordem, tipo) on public.marcas to anon, authenticated;
drop policy if exists "logos aprovados são públicos" on public.marcas;
drop policy if exists "marcas do site são públicas" on public.marcas;
create policy "marcas do site são públicas" on public.marcas for select using (mostrar_no_site);
