"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { CAMPOS_QUADRO } from "@/lib/quadro";
import { serviceClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TEXTO: Record<string, number> = { title: 200, client: 200, year: 12, role: 300, description: 6000, video_url: 600, ficha_tecnica: 3000, observacao: 1000 };
const BOOL = ["selecionado", "thumb_reprovada"];
const CATS = ["tv", "eventos", "publicidade", "politica"];

/** Salva uma célula da planilha. Só colunas da lista; o valor é limpo e limitado. */
export async function salvarCelula(id: string, campo: string, valor: string | boolean | string[] | null): Promise<{ ok: boolean; erro?: string }> {
  await requireAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Projeto inválido." };
  let v: string | boolean | string[] | null;
  if (campo === "categorias") v = Array.isArray(valor) && valor.length ? valor.map(s => String(s).slice(0, 80)).slice(0, 30) : null;
  else if (BOOL.includes(campo)) v = Boolean(valor);
  else if (campo === "category") { v = String(valor) || null; if (v && !CATS.includes(v)) return { ok: false, erro: "Categoria inválida." }; }
  else if (campo in TEXTO) { v = String(valor).trim().slice(0, TEXTO[campo]) || null; if (campo === "title" && !v) return { ok: false, erro: "O título não pode ficar vazio." }; }
  else return { ok: false, erro: "Coluna não editável." };
  const { error } = await serviceClient().from("projects").update({ [campo]: v }).eq("id", id);
  if (error) return { ok: false, erro: /categorias/.test(error.message) ? "Rode a migration 0025." : /selecionado|thumb_reprovada|observacao/.test(error.message) ? "Rode as migrations 0022 e 0023." : "Não consegui salvar." };
  revalidatePath("/admin/quadro"); revalidatePath("/admin/dashboard"); revalidatePath("/projetos");
  return { ok: true };
}

/** Quais campos contam como obrigatórios (vermelho quando faltam). */
export async function salvarObrigatorios(keys: string[]): Promise<{ ok: boolean; erro?: string }> {
  await requireAdmin();
  const validos = keys.filter(k => CAMPOS_QUADRO.some(c => c.key === k) || /^x-[a-z0-9-]{1,40}$/.test(k));
  const { error } = await serviceClient().from("quadro_config").upsert({ id: 1, obrigatorios: validos, atualizado_em: new Date().toISOString() });
  if (error) return { ok: false, erro: "Rode a migration 0024 no Supabase." };
  revalidatePath("/admin/planilha"); revalidatePath("/admin/quadro"); revalidatePath("/admin/dashboard");
  return { ok: true };
}
