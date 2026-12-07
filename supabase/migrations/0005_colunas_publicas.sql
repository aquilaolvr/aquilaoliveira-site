-- Visitantes (anon) leem só as colunas que o site público mostra (lib/projects.ts → PUBLIC_COLUMNS).
-- Campos internos (links de origem, nomes do Frame.io, erros do worker, sugestões da IA) ficam só para o painel.
revoke select on public.projects from anon, authenticated;
grant select (slug, number, title, client, category, subgroup, role, year, description, cover_url,
              clip_mp4_url, clip_webm_url, stills, video_url, results, featured, sort_order, status,
              updated_at, published_at)
  on public.projects to anon, authenticated;
