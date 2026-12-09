"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX = 2 * 1024 * 1024;
type Falha = { ok: false; erro: string };

function refresh() { for (const p of ["/admin/fotos", "/", "/sobre", "/projetos"]) revalidatePath(p); }

/** Foto livre, passo 1: endereço de upload de uso único (nenhuma chave vai para o navegador). */
export async function pedirUploadFoto(ext: string): Promise<{ ok: true; path: string; token: string } | Falha> {
  await requireAdmin();
  if (!["webp", "jpg"].includes(ext)) return { ok: false, erro: "Formato não aceito." };
  const path = `galeria/foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { data, error } = await serviceClient().storage.from("media").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, erro: "Não consegui preparar o envio." };
  return { ok: true, path, token: data.token };
}

/** Foto livre, passo 2: confere o tamanho e cria a linha na tabela fotos. */
export async function confirmarFoto(path: string, legenda: string): Promise<{ ok: true } | Falha> {
  await requireAdmin();
  const m = path.match(/^galeria\/(foto-[a-z0-9-]+\.(webp|jpg))$/);
  if (!m) return { ok: false, erro: "Arquivo inválido." };
  const db = serviceClient();
  const { data: lista } = await db.storage.from("media").list("galeria", { search: m[1], limit: 5 });
  const f = lista?.find(x => x.name === m[1]);
  const tam = Number((f?.metadata as { size?: number } | undefined)?.size ?? NaN);
  if (!f || !Number.isFinite(tam)) return { ok: false, erro: "Não encontrei o arquivo enviado." };
  if (tam > MAX) { await db.storage.from("media").remove([path]); return { ok: false, erro: "Foto maior que 2 MB." }; }
  const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;
  const { error } = await db.from("fotos").insert({ url, legenda: String(legenda ?? "").trim().slice(0, 140) || null });
  if (error) return { ok: false, erro: error.message.includes("fotos") ? "Rode a migration 0013 no Supabase." : "Não consegui salvar." };
  refresh();
  return { ok: true };
}

/** Foto de projeto: depois de enviada (pedirUpload/confirmarUpload do editor), entra no fim das fotos internas. */
export async function adicionarStills(id: string, urls: string[]): Promise<{ ok: true } | Falha> {
  await requireAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Projeto inválido." };
  const db = serviceClient();
  const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/projetos/${id}/`;
  const novas = (Array.isArray(urls) ? urls : []).filter(u => typeof u === "string" && u.startsWith(base)).slice(0, 100);
  if (!novas.length) return { ok: false, erro: "Nenhuma foto válida." };
  const { data: p } = await db.from("projects").select("stills").eq("id", id).maybeSingle();
  if (!p) return { ok: false, erro: "Projeto não encontrado." };
  const stills = [...((p.stills as string[] | null) ?? []), ...novas.filter(u => !(p.stills ?? []).includes(u))];
  const { error } = await db.from("projects").update({ stills }).eq("id", id);
  if (error) return { ok: false, erro: "Não consegui salvar no projeto." };
  refresh(); revalidatePath(`/admin/projetos/${id}`);
  return { ok: true };
}

export async function mostrarFoto(id: string, mostrar: boolean) {
  await requireAdmin();
  if (!UUID.test(id)) return;
  await serviceClient().from("fotos").update({ mostrar_na_galeria: Boolean(mostrar) }).eq("id", id);
  refresh();
}

export async function apagarFoto(id: string) {
  await requireAdmin();
  if (!UUID.test(id)) return;
  const db = serviceClient();
  const { data } = await db.from("fotos").select("url").eq("id", id).maybeSingle();
  const caminho = String(data?.url ?? "").split("/storage/v1/object/public/media/")[1];
  await db.from("fotos").delete().eq("id", id);
  if (caminho && /^galeria\/foto-[a-z0-9-]+\.(webp|jpg)$/.test(caminho)) await db.storage.from("media").remove([caminho]);
  refresh();
}
