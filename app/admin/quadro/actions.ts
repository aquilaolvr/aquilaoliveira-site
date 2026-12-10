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

const VALORES = ["ok", "parcial", "falta", "na", "aberto"];
const ERRO_0026 = "Rode a migration 0026 no Supabase.";

/** Valor de uma célula do quadro escolhido à mão (null = volta ao automático). */
export async function salvarStatus(id: string, chave: string, valor: string | null): Promise<{ ok: boolean; erro?: string }> {
  await requireAdmin();
  if (!UUID.test(id) || !/^[a-z0-9-]{1,48}$/.test(chave)) return { ok: false, erro: "Célula inválida." };
  if (valor !== null && !VALORES.includes(valor)) return { ok: false, erro: "Valor inválido." };
  const db = serviceClient();
  const { data, error } = await db.from("projects").select("quadro_status").eq("id", id).maybeSingle();
  if (error) return { ok: false, erro: ERRO_0026 };
  const atual = { ...((data?.quadro_status ?? {}) as Record<string, string>) };
  if (valor === null) delete atual[chave]; else atual[chave] = valor;
  const { error: e2 } = await db.from("projects").update({ quadro_status: atual }).eq("id", id);
  if (e2) return { ok: false, erro: ERRO_0026 };
  revalidatePath("/admin/quadro"); revalidatePath("/admin/dashboard");
  return { ok: true };
}

/** Ordem da linha no quadro (não mexe na ordem do site). */
export async function salvarOrdem(id: string, ordem: number | null): Promise<{ ok: boolean; erro?: string }> {
  await requireAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Projeto inválido." };
  const v = ordem === null || !Number.isFinite(ordem) ? null : Math.max(-9999, Math.min(9999, Math.round(ordem)));
  const { error } = await serviceClient().from("projects").update({ quadro_ordem: v }).eq("id", id);
  if (error) return { ok: false, erro: ERRO_0026 };
  revalidatePath("/admin/quadro");
  return { ok: true };
}

/** Colunas extras do quadro (manuais), na ordem em que aparecem. */
export async function salvarExtras(nomes: string[]): Promise<{ ok: boolean; erro?: string }> {
  await requireAdmin();
  const limpos = [...new Set(nomes.map(n => String(n).trim().slice(0, 40)).filter(Boolean))].slice(0, 20);
  const db = serviceClient();
  const { data: atual } = await db.from("quadro_config").select("obrigatorios").eq("id", 1).maybeSingle();
  const { error } = await db.from("quadro_config").upsert({
    id: 1, extras: limpos, atualizado_em: new Date().toISOString(),
    obrigatorios: (atual?.obrigatorios as string[] | undefined) ?? ["titulo", "thumb", "descricao", "conteudo", "cliente", "categoria"],
  });
  if (error) return { ok: false, erro: ERRO_0026 };
  revalidatePath("/admin/quadro"); revalidatePath("/admin/dashboard");
  return { ok: true };
}
