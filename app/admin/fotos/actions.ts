"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { apagarArquivo, caminhoDaUrl, type Envio, prepararEnvio, tamanhoEnviado, urlPublica } from "@/lib/storage";
import { serviceClient } from "@/lib/supabase/server";
import { fotosDe, limpaMidias, midiasDe, type Midia } from "@/lib/midias";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX = 2 * 1024 * 1024;
type Falha = { ok: false; erro: string };

function refresh() { for (const p of ["/admin/fotos", "/", "/sobre", "/projetos"]) revalidatePath(p); }

/** Foto livre, passo 1: endereço de upload de uso único (nenhuma chave vai para o navegador). */
export async function pedirUploadFoto(ext: string): Promise<({ ok: true } & Envio) | Falha> {
  await requireAdmin();
  if (!["webp", "jpg"].includes(ext)) return { ok: false, erro: "Formato não aceito." };
  const path = `galeria/foto-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const e = await prepararEnvio(path);
  return e ? { ok: true, ...e } : { ok: false, erro: "Não consegui preparar o envio." };
}

/** Foto livre, passo 2: confere o tamanho e cria a linha na tabela fotos. */
export async function confirmarFoto(path: string, legenda: string): Promise<{ ok: true } | Falha> {
  await requireAdmin();
  const m = path.match(/^galeria\/(foto-[a-z0-9-]+\.(webp|jpg))$/);
  if (!m) return { ok: false, erro: "Arquivo inválido." };
  const db = serviceClient();
  const tam = await tamanhoEnviado(path);
  if (tam === null) return { ok: false, erro: "Não encontrei o arquivo enviado." };
  if (tam > MAX) { await apagarArquivo(path); return { ok: false, erro: "Foto maior que 2 MB." }; }
  const url = urlPublica(path);
  const { error } = await db.from("fotos").insert({ url, legenda: String(legenda ?? "").trim().slice(0, 140) || null });
  if (error) return { ok: false, erro: error.message.includes("fotos") ? "Rode a migration 0013 no Supabase." : "Não consegui salvar." };
  refresh();
  return { ok: true };
}

/** Fotos e vídeos de projeto já enviados (pedirUpload/confirmarUpload): entram no fim da galeria do projeto. */
export async function adicionarMidias(id: string, itens: Midia[]): Promise<{ ok: true } | Falha> {
  await requireAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Projeto inválido." };
  const doProjeto = (u: unknown) => typeof u === "string" && (caminhoDaUrl(u) ?? "").startsWith(`projetos/${id}/`);
  const novas = limpaMidias(itens).filter(m => doProjeto(m.url) && (!m.poster || doProjeto(m.poster))).slice(0, 100);
  if (!novas.length) return { ok: false, erro: "Nenhum arquivo válido." };
  const db = serviceClient();
  let { data: p, error } = await db.from("projects").select("stills, midias").eq("id", id).maybeSingle();
  const semColuna = Boolean(error);
  if (semColuna) ({ data: p } = await db.from("projects").select("stills").eq("id", id).maybeSingle() as never);   // antes da 0027
  if (!p) return { ok: false, erro: "Projeto não encontrado." };
  const ms = [...midiasDe(p), ...novas];
  const juntas = limpaMidias(ms);
  const patch: Record<string, unknown> = { stills: fotosDe(juntas) };
  if (!semColuna) patch.midias = juntas;
  else if (novas.some(m => m.tipo === "video")) return { ok: false, erro: "Rode a migration 0027 no Supabase para guardar vídeos." };
  const { error: e2 } = await db.from("projects").update(patch).eq("id", id);
  if (e2) return { ok: false, erro: "Não consegui salvar no projeto." };
  refresh(); revalidatePath(`/admin/projetos/${id}`);
  return { ok: true };
}

/** Compatível com o envio antigo: só fotos. */
export async function adicionarStills(id: string, urls: string[]): Promise<{ ok: true } | Falha> {
  return adicionarMidias(id, (Array.isArray(urls) ? urls : []).map(url => ({ tipo: "foto" as const, url, home: true })));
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
  const caminho = caminhoDaUrl(String(data?.url ?? ""));
  await db.from("fotos").delete().eq("id", id);
  if (caminho && /^galeria\/foto-[a-z0-9-]+\.(webp|jpg)$/.test(caminho)) await apagarArquivo(caminho);
  refresh();
}
