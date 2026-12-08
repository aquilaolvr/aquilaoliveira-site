import { cache } from "react";
import seed from "./seed-projects.json";
import { hasSupabase } from "./env";
import { publicClient } from "./supabase/server";
import type { Project } from "./types";

// Sem banco, o site usa os dados de exemplo — mas só os publicados (rascunhos ficam para o painel).
const SEED = (seed as unknown as Project[]).filter(p => p.status === "publicado");

/** Só as colunas que o site público usa (menos dados trafegando). */
const PUBLIC_COLUMNS = "slug, number, title, client, category, subgroup, role, year, description, page_text, ficha, cover_url, clip_mp4_url, clip_webm_url, stills, video_url, results, featured, sort_order, status, updated_at, published_at";

/**
 * Projetos publicados, na ordem do portfólio.
 * cache(): na mesma renderização (metadados + página + Schema) o banco é consultado uma vez só.
 */
export const getPublished = cache(async (): Promise<Project[]> => {
  if (!hasSupabase) return SEED;
  const { data, error } = await publicClient()
    .from("projects").select(PUBLIC_COLUMNS).eq("status", "publicado")
    .order("sort_order", { ascending: true, nullsFirst: false }).order("published_at", { ascending: false });
  if (error) { console.error("[projects] erro ao ler do Supabase, usando dados de exemplo:", error.message); return SEED; }
  return (data ?? []) as unknown as Project[];
});

export async function getBySlug(slug: string): Promise<Project | null> {
  const all = await getPublished();
  return all.find(p => p.slug === slug) ?? null;
}
