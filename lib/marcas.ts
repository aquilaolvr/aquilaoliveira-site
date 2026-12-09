import { cache } from "react";
import { hasSupabase } from "./env";
import { publicClient } from "./supabase/server";

export type LogoMarca = { nome: string; logo_url: string };
export type TipoMarca = "marca" | "agencia" | "artista";
export type MarcaSite = { nome: string; logo: string | null; tipo: TipoMarca };

/** Marcas marcadas "mostrar no site" (a RLS já filtra). Logo só quando aprovado. Sem a tabela: lista vazia. */
export const getMarcasSite = cache(async (): Promise<MarcaSite[]> => {
  if (!hasSupabase) return [];
  const { data, error } = await publicClient().from("marcas").select("nome, logo_url, logo_status, ordem, tipo")
    .order("ordem", { ascending: true, nullsFirst: false }).order("nome");
  if (error) {
    // antes da migration 0012: só os logos aprovados, todos como "marca"
    const old = await publicClient().from("marcas").select("nome, logo_url, ordem").order("ordem", { ascending: true, nullsFirst: false }).order("nome");
    return (old.data ?? []).filter(m => m.logo_url).map(m => ({ nome: String(m.nome), logo: String(m.logo_url), tipo: "marca" as TipoMarca }));
  }
  return (data ?? []).map(m => ({
    nome: String(m.nome),
    logo: m.logo_status === "aprovado" && m.logo_url ? String(m.logo_url) : null,
    tipo: (["marca", "agencia", "artista"].includes(m.tipo) ? m.tipo : "marca") as TipoMarca,
  }));
});
