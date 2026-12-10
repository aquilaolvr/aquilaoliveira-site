import { cache } from "react";
import { hasSupabase, hasServiceRole } from "./env";
import { publicClient, serviceClient } from "./supabase/server";
import { CATS_PADRAO, type Cat, type TipoCat } from "./tags";

const COLS = "slug, nome, tipo, ordem, palavras, visivel";
const limpa = (rows: Record<string, unknown>[]): Cat[] => rows.map(r => ({
  slug: String(r.slug), nome: String(r.nome), tipo: (r.tipo === "setor" ? "setor" : "categoria") as TipoCat,
  ordem: Number(r.ordem ?? 0), palavras: Array.isArray(r.palavras) ? (r.palavras as string[]) : [], visivel: r.visivel !== false,
}));

/** Categorias visíveis do site (a RLS só entrega as visíveis). Sem a tabela ou vazia: o padrão do código. */
export const getCategorias = cache(async (): Promise<Cat[]> => {
  if (!hasSupabase) return CATS_PADRAO;
  const { data, error } = await publicClient().from("categorias").select(COLS).order("ordem").order("nome");
  if (error || !data?.length) return CATS_PADRAO;
  return limpa(data).filter(c => c.visivel);
});

/** Todas as categorias, inclusive as ocultas (painel). */
export async function getCategoriasAdmin(): Promise<{ cats: Cat[]; tabela: boolean }> {
  if (!hasServiceRole) return { cats: CATS_PADRAO, tabela: false };
  const { data, error } = await serviceClient().from("categorias").select(COLS).order("ordem").order("nome");
  if (error) return { cats: CATS_PADRAO, tabela: false };
  return { cats: data?.length ? limpa(data) : CATS_PADRAO, tabela: true };
}

export { nomeDe } from "./tags";
