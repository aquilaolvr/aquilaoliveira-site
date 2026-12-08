import { cache } from "react";
import { hasSupabase } from "./env";
import { publicClient } from "./supabase/server";

export type LogoMarca = { nome: string; logo_url: string };

/** Logos aprovados e marcados "mostrar no site" (a RLS já filtra). Sem a tabela ainda: lista vazia. */
export const getLogos = cache(async (): Promise<LogoMarca[]> => {
  if (!hasSupabase) return [];
  const { data, error } = await publicClient().from("marcas").select("nome, logo_url, ordem")
    .order("ordem", { ascending: true, nullsFirst: false }).order("nome");
  if (error) return [];
  return (data ?? []).filter(m => m.logo_url) as LogoMarca[];
});
