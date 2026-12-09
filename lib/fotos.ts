import { cache } from "react";
import { hasSupabase } from "./env";
import { mediaSrc } from "./media";
import { publicClient } from "./supabase/server";
import type { FotoLivre } from "./v2";

/** Fotos livres da galeria (painel → Fotos). Sem a tabela ainda (antes da 0013): lista vazia. */
export const getFotosLivres = cache(async (): Promise<FotoLivre[]> => {
  if (!hasSupabase) return [];
  const { data, error } = await publicClient().from("fotos").select("url, legenda, ordem, criado_em")
    .order("ordem", { ascending: true, nullsFirst: false }).order("criado_em", { ascending: false }).limit(60);
  if (error) return [];
  return (data ?? []).map(f => ({ url: mediaSrc(String(f.url)), legenda: f.legenda ?? null }));
});
