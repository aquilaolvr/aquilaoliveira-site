import { cache } from "react";
import seed from "./seed-projects.json";
import { hasSupabase } from "./env";
import { withMedia } from "./media";
import { publicClient } from "./supabase/server";
import type { Project } from "./types";

// Sem banco, o site usa os dados de exemplo — mas só os publicados (rascunhos ficam para o painel).
const SEED = (seed as unknown as Project[]).filter(p => p.status === "publicado").map(withMedia);

/** Só as colunas que o site público usa (menos dados trafegando). */
const PUBLIC_COLUMNS = "slug, number, title, client, category, subgroup, role, year, description, cover_url, clip_mp4_url, clip_webm_url, stills, video_url, results, featured, sort_order, status, updated_at, published_at";

/**
 * Projetos publicados, na ordem do portfólio.
 * cache(): na mesma renderização (metadados + página + Schema) o banco é consultado uma vez só.
 */
export const getPublished = cache(async (): Promise<Project[]> => {
  if (!hasSupabase) return SEED;
  const ler = (cols: string) => publicClient()
    .from("projects").select(cols).eq("status", "publicado")
    .order("sort_order", { ascending: true, nullsFirst: false }).order("published_at", { ascending: false });
  // ficha_tecnica vem da migration 0009: se ela ainda não rodou, o site segue sem a ficha (em vez de cair)
  let { data, error } = await ler(`${PUBLIC_COLUMNS}, ficha_tecnica`);
  if (error?.code === "42703" || error?.code === "42501") ({ data, error } = await ler(PUBLIC_COLUMNS));
  if (error) { console.error("[projects] erro ao ler do Supabase, usando dados de exemplo:", error.message); return SEED; }
  return ((data ?? []) as unknown as Project[]).map(withMedia);
});

export async function getBySlug(slug: string): Promise<Project | null> {
  const all = await getPublished();
  return all.find(p => p.slug === slug) ?? null;
}
