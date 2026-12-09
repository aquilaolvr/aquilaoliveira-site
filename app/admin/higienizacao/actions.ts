"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export type Troca = { id: string; title: string; client: string };

/**
 * Grava só as linhas que você marcou. Muda título e cliente e liga o projeto à marca do cliente
 * (cria a marca se não existir; marca nova entra fora do site). Não mexe no slug (links já publicados continuam valendo).
 */
export async function aplicarHigiene(trocas: Troca[]): Promise<{ ok: number; erros: string[] }> {
  await requireAdmin();
  if (!Array.isArray(trocas) || trocas.length > 500) return { ok: 0, erros: ["Lista inválida."] };
  const db = serviceClient();
  const { data: marcas } = await db.from("marcas").select("id, nome");
  const porNome = new Map((marcas ?? []).map(m => [String(m.nome).trim().toLowerCase(), m.id as string]));
  const erros: string[] = [];
  let ok = 0;
  for (const t of trocas) {
    const id = String(t?.id ?? "");
    const title = String(t?.title ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
    const client = String(t?.client ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
    if (!UUID.test(id) || !title) { erros.push(`Linha ignorada (${title || id}).`); continue; }
    let marca_id: string | null = null;
    if (client) {
      const k = client.toLowerCase();
      marca_id = porNome.get(k) ?? null;
      if (!marca_id) {
        const { data: nova } = await db.from("marcas").insert({ nome: client }).select("id").single();
        marca_id = (nova?.id as string) ?? null;
        if (marca_id) porNome.set(k, marca_id);
      }
    }
    const { error } = await db.from("projects").update({ title, client: client || null, marca_id }).eq("id", id);
    if (error) erros.push(`${title}: ${error.message}`); else ok++;
  }
  revalidatePath("/admin"); revalidatePath("/admin/higienizacao"); revalidatePath("/admin/marcas"); revalidatePath("/");
  return { ok, erros };
}

/** Apaga marcas que ficaram sem projeto, sem logo e fora do site (ex.: "HILTON" depois de virar "Hilton Coelho"). */
export async function limparMarcasSoltas(ids: string[]): Promise<{ ok: number }> {
  await requireAdmin();
  const validos = (Array.isArray(ids) ? ids : []).filter(i => UUID.test(String(i))).slice(0, 500);
  if (!validos.length) return { ok: 0 };
  const db = serviceClient();
  const { data: usadas } = await db.from("projects").select("marca_id").in("marca_id", validos);
  const emUso = new Set((usadas ?? []).map(u => u.marca_id as string));
  const apagar = validos.filter(i => !emUso.has(i));
  if (!apagar.length) return { ok: 0 };
  const { count } = await db.from("marcas").delete({ count: "exact" })
    .in("id", apagar).eq("mostrar_no_site", false).is("logo_url", null);
  revalidatePath("/admin/marcas"); revalidatePath("/admin/higienizacao");
  return { ok: count ?? 0 };
}
