-- =====================================================================
-- Produtora (contratante) de cada projeto, separada da agência.
-- Ex.: Festival de Verão → agência Gamboa, produtora 42 Polegadas.
-- As duas apontam para a tabela marcas (tipo 'agencia' = agências e produtoras).
-- Rode depois da 0016. Não apaga nada. Pode rodar mais de uma vez.
-- =====================================================================
alter table public.projects add column if not exists produtora_id uuid references public.marcas (id) on delete set null;
create index if not exists projects_produtora_idx on public.projects (produtora_id);

-- Gamboa como agência (cria se não existir)
insert into public.marcas (nome, tipo, mostrar_no_site)
select 'Gamboa', 'agencia', true
where not exists (select 1 from public.marcas where lower(nome) = 'gamboa');
update public.marcas set tipo = 'agencia' where lower(nome) = 'gamboa';

-- Festival de Verão: cliente Bahia Eventos (dona do festival), agência Gamboa, produtora 42 Polegadas
update public.projects set
  client        = 'Bahia Eventos',
  agencia_id    = (select id from public.marcas where lower(nome) = 'gamboa' limit 1),
  produtora_id  = (select id from public.marcas where lower(nome) = '42 polegadas' limit 1),
  marca_id      = (select id from public.marcas where lower(nome) = 'bahia eventos' limit 1),
  ficha_tecnica = 'Cliente: Bahia Eventos' || chr(10) || 'Agência: Gamboa' || chr(10) || 'Produtora: 42 Polegadas' || chr(10) || 'Motion Designer: Áquila Oliveira' || chr(10) || 'Edições: 2022, 2023 e 2024'
where slug = 'festival-de-verao';
