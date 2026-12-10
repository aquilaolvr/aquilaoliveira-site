-- =====================================================================
-- Quadro de status (/admin/quadro): banco de projetos × selecionados + thumb reprovada.
--   selecionado      → o projeto entrou no quadro da equipe (a fila do que vai ser publicado)
--   thumb_reprovada  → a thumb automática não serviu; vira "em aberto" até alguém trocar
-- Pode rodar mais de uma vez.
-- =====================================================================
alter table public.projects add column if not exists selecionado boolean not null default false;
alter table public.projects add column if not exists thumb_reprovada boolean not null default false;
-- quem já está publicado entra no quadro de saída
update public.projects set selecionado = true where status = 'publicado' and selecionado = false;
