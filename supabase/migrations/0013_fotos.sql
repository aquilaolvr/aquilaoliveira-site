-- =====================================================================
-- Fotos livres da galeria (sem projeto), enviadas em lote pelo painel (/admin/fotos).
-- Fotos de um projeto continuam indo para projects.stills (fotos internas do projeto).
-- Pode rodar mais de uma vez.
-- =====================================================================

create table if not exists public.fotos (
  id                 uuid primary key default gen_random_uuid(),
  url                text not null,
  legenda            text,
  ordem              integer,
  mostrar_na_galeria boolean not null default true,
  criado_em          timestamptz not null default now()
);
create index if not exists fotos_ordem_idx on public.fotos (ordem, criado_em desc);

alter table public.fotos enable row level security;
revoke all on public.fotos from anon, authenticated;
grant select (url, legenda, ordem, criado_em) on public.fotos to anon, authenticated;
grant select, insert, update, delete on public.fotos to service_role;   -- o painel (chave secreta)
drop policy if exists "fotos da galeria são públicas" on public.fotos;
create policy "fotos da galeria são públicas" on public.fotos for select using (mostrar_na_galeria);
