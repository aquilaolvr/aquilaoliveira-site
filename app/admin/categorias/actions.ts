"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin, slugify } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import { CATS_PADRAO } from "@/lib/tags";

type R = { ok: boolean; erro?: string };
const ERRO_TABELA = "Rode a migration 0025 no Supabase.";
function refresh() { for (const p of ["/admin/categorias", "/admin/planilha", "/projetos", "/"]) revalidatePath(p); }
const palavras = (v: FormDataEntryValue | null) =>
  String(v ?? "").split(/[,\n]/).map(s => s.trim().toLowerCase()).filter(Boolean).slice(0, 60).map(s => s.slice(0, 60));
const dados = (f: FormData) => ({
  nome: String(f.get("nome") ?? "").trim().slice(0, 60),
  tipo: f.get("tipo") === "setor" ? "setor" : "categoria",
  ordem: Math.max(0, Math.min(9999, Number(f.get("ordem")) || 100)),
  palavras: palavras(f.get("palavras")),
  visivel: f.get("visivel") === "on",
});

/** Se a tabela está vazia, grava o padrão antes (para editar em cima dele). */
async function garantePadrao() {
  const db = serviceClient();
  const { count, error } = await db.from("categorias").select("id", { count: "exact", head: true });
  if (error) return false;
  if (!count) await db.from("categorias").insert(CATS_PADRAO.map(({ slug, nome, tipo, ordem, palavras, visivel }) => ({ slug, nome, tipo, ordem, palavras, visivel })));
  return true;
}

export async function criarCategoria(form: FormData): Promise<void> {
  await requireAdmin();
  const d = dados(form);
  if (!d.nome) return;
  if (!(await garantePadrao())) throw new Error(ERRO_TABELA);
  const base = slugify(d.nome) || "categoria";
  const { error } = await serviceClient().from("categorias").insert({ ...d, slug: d.tipo === "setor" ? `setor-${base}` : base, visivel: true });
  if (error) throw new Error(error.code === "23505" ? "Já existe uma categoria com esse nome." : ERRO_TABELA);
  refresh();
}

export async function salvarCategoria(slug: string, form: FormData): Promise<void> {
  await requireAdmin();
  const d = dados(form);
  if (!d.nome) return;
  if (!(await garantePadrao())) throw new Error(ERRO_TABELA);
  const { error } = await serviceClient().from("categorias").update(d).eq("slug", slug);
  if (error) throw new Error("Não consegui salvar.");
  refresh();
}

export async function apagarCategoria(slug: string): Promise<R> {
  await requireAdmin();
  if (!(await garantePadrao())) return { ok: false, erro: ERRO_TABELA };
  const { error } = await serviceClient().from("categorias").delete().eq("slug", slug);
  refresh();
  return error ? { ok: false, erro: "Não consegui apagar." } : { ok: true };
}
