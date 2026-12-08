-- =====================================================================
-- Marcas (clientes) com logo. O painel busca o logo sozinho (Brandfetch/Wikimedia)
-- ou você sobe o PNG; só aparece no site o logo APROVADO e marcado "mostrar no site".
-- Não apaga nada. Pode rodar mais de uma vez.
-- =====================================================================

create table if not exists public.marcas (
  id               uuid primary key default gen_random_uuid(),
  nome             text not null,
  site             text,                     -- domínio usado para buscar o logo (ex.: globo.com)
  logo_url         text,
  logo_status      text not null default 'pendente' check (logo_status in ('pendente', 'automatico', 'aprovado')),
  mostrar_no_site  boolean not null default false,
  ordem            integer,
  criado_em        timestamptz not null default now()
);
create unique index if not exists marcas_nome_unico on public.marcas (lower(nome));

-- Cada projeto aponta para a sua marca (o texto "cliente" continua existindo).
alter table public.projects add column if not exists marca_id uuid references public.marcas (id) on delete set null;
create index if not exists projects_marca_idx on public.projects (marca_id);

-- Segurança: visitante lê só nome, logo e ordem, e só dos logos aprovados e marcados para o site.
alter table public.marcas enable row level security;
revoke all on public.marcas from anon, authenticated;
grant select (nome, logo_url, ordem) on public.marcas to anon, authenticated;
drop policy if exists "logos aprovados são públicos" on public.marcas;
create policy "logos aprovados são públicos" on public.marcas
  for select using (mostrar_no_site and logo_status = 'aprovado' and logo_url is not null);

-- Marcas e artistas que já estão no site (mídia kit e faixa de clientes): marcadas para o site.
insert into public.marcas (nome, site, mostrar_no_site, ordem) values
  ('Governo Federal', 'gov.br', true, 1),
  ('Sony Music', 'sonymusic.com', true, 2),
  ('ChatGPT', 'chatgpt.com', true, 3),
  ('AFROPUNK', 'afropunk.com', true, 4),
  ('TV Globo', 'globo.com', true, 5),
  ('Bayer', 'bayer.com', true, 6),
  ('Leroy Merlin', 'leroymerlin.com.br', true, 7),
  ('Seda', null, true, 8),
  ('Petrobahia', 'petrobahia.com.br', true, 9),
  ('IDW', null, true, 10),
  ('Devassa', 'devassa.com.br', true, 11),
  ('Gotemburgo Volvo', null, true, 12),
  ('UniFTC', 'uniftc.edu.br', true, 13),
  ('Afrolatin Travels', null, true, 14),
  ('Confederação Baiana de Triathlon', null, true, 15),
  ('Anitta', null, true, 16),
  ('Ludmilla', null, true, 17),
  ('Xande de Pilares', null, true, 18),
  ('Xanddy Harmonia', null, true, 19),
  ('Tony Salles', null, true, 20),
  ('Parangolé', null, true, 21),
  ('Olodum', null, true, 22),
  ('Filhos de Jorge', null, true, 23),
  ('Dellacruz', null, true, 24),
  ('Italo Melo', null, true, 25),
  ('Rede Bahia', 'redebahia.com.br', true, 26),
  ('Globo Esporte', 'ge.globo', true, 27),
  ('Sony', 'sony.com', true, 28),
  ('Budweiser', 'budweiser.com', true, 29),
  ('Hiperideal', 'hiperideal.com.br', true, 30),
  ('UNEX', 'unex.edu.br', true, 31),
  ('É o Tchan', null, true, 32),
  ('Harmonia do Samba', null, true, 33),
  ('Delacruz', null, true, 34),
  ('Igor Kannário', null, true, 35),
  ('Governo da Bahia', 'ba.gov.br', true, 36),
  ('SECULT-BA', null, true, 37)
on conflict do nothing;

-- Clientes dos projetos (base importada): entram como marcas, fora do site até você marcar.
insert into public.marcas (nome)
select distinct on (lower(trim(client))) trim(client)
  from public.projects
 where client is not null and length(trim(client)) > 1
on conflict do nothing;

-- Liga cada projeto à marca de mesmo nome (sem diferenciar maiúsculas).
update public.projects p
   set marca_id = m.id
  from public.marcas m
 where p.marca_id is null and p.client is not null and lower(trim(p.client)) = lower(m.nome);
