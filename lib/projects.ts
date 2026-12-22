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
  // colunas de migrations mais novas (ficha_tecnica 0009, categorias 0025, midias 0027): se ainda não rodaram, o site segue sem elas
  const falta = (e: typeof error) => e?.code === "42703" || e?.code === "42501";
  let { data, error } = await ler(`${PUBLIC_COLUMNS}, ficha_tecnica, categorias, midias, orientation`);
  if (falta(error)) ({ data, error } = await ler(`${PUBLIC_COLUMNS}, ficha_tecnica, categorias, midias`));
  if (falta(error)) ({ data, error } = await ler(`${PUBLIC_COLUMNS}, ficha_tecnica, categorias`));
  if (falta(error)) ({ data, error } = await ler(`${PUBLIC_COLUMNS}, ficha_tecnica`));
  if (falta(error)) ({ data, error } = await ler(PUBLIC_COLUMNS));
  if (error) { console.error("[projects] erro ao ler do Supabase, usando dados de exemplo:", error.message); return SEED; }
  return ((data ?? []) as unknown as Project[]).map(withMedia);
});

export async function getBySlug(slug: string): Promise<Project | null> {
  const all = await getPublished();
  return all.find(p => p.slug === slug) ?? null;
}
