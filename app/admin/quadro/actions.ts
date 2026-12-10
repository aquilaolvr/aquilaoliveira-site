"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function mudar(id: string, patch: Record<string, boolean>) {
  await requireAdmin();
  if (!UUID.test(id)) return;
  const { error } = await serviceClient().from("projects").update(patch).eq("id", id);
  if (error) throw new Error(/column|selecionado|thumb_reprovada/.test(error.message) ? "Rode a migration 0022 no Supabase." : "Não consegui salvar.");
  revalidatePath("/admin/quadro");
}

/** Põe o projeto no quadro da equipe (ou tira de volta para o banco). */
export async function selecionar(id: string, valor: boolean) { await mudar(id, { selecionado: valor }); }
/** Reprova (ou aprova de novo) a thumb automática: reprovada aparece como "em aberto". */
export async function reprovarThumb(id: string, valor: boolean) { await mudar(id, { thumb_reprovada: valor }); }
