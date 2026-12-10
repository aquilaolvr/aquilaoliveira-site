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

/** Observação fixa do projeto (o que falta, combinados, avisos): um texto só, que a equipe edita. */
export async function salvarObservacao(id: string, form: FormData) {
  await requireAdmin();
  if (!UUID.test(id)) return;
  const texto = String(form.get("observacao") ?? "").trim().slice(0, 1000) || null;
  const { error } = await serviceClient().from("projects").update({ observacao: texto }).eq("id", id);
  if (error) throw new Error("Rode a migration 0023 no Supabase.");
  revalidatePath("/admin/quadro");
}

/** Comentário na conversa do projeto, assinado com o e-mail de quem escreveu. */
export async function comentar(id: string, form: FormData) {
  const { email } = await requireAdmin();
  if (!UUID.test(id)) return;
  const texto = String(form.get("texto") ?? "").trim().slice(0, 1000);
  if (!texto) return;
  const { error } = await serviceClient().from("projeto_comentarios").insert({ project_id: id, autor: email, texto });
  if (error) throw new Error("Rode a migration 0023 no Supabase.");
  revalidatePath("/admin/quadro");
}

/** Apaga um comentário: só o autor (ou o dono) pode. */
export async function apagarComentario(id: number) {
  const { email, isOwner } = await requireAdmin();
  const db = serviceClient();
  const q = db.from("projeto_comentarios").delete().eq("id", id);
  await (isOwner ? q : q.eq("autor", email));
  revalidatePath("/admin/quadro");
}
