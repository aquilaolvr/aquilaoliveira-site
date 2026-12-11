"use server";
import { fotosDe, limpaMidias, type Midia } from "@/lib/midias";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, slugify } from "@/lib/admin";
import { serviceClient, sessionClient } from "@/lib/supabase/server";
import { dispatchWorker } from "@/lib/worker";
import type { Results } from "@/lib/types";

const METRIC_KEYS = ["views", "alcance", "impressoes", "publico", "curtidas", "comentarios", "compartilhamentos", "salvamentos"] as const;
const str = (f: FormData, k: string) => { const v = String(f.get(k) ?? "").trim(); return v || null; };

/** Link do Frame.io (arquivo aberto, compartilhamento ou link curto f.io). */
function isFrameio(url: string): boolean {
  try { const h = new URL(url).hostname.toLowerCase(); return h === "f.io" || h === "frame.io" || h.endsWith(".frame.io"); } catch { return false; }
}

/** Aceita só http(s) — o resto o worker confere de novo antes de baixar. */
function cleanUrl(v: string | null): string | null {
  if (!v) return null;
  try { const u = new URL(v); return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null; } catch { return null; }
}

function refresh(slug?: string | null) {
  revalidatePath("/"); revalidatePath("/projetos");
  if (slug) revalidatePath(`/projeto/${slug}`);
  revalidatePath("/admin");
}

async function log(project_id: string, step: string, message: string) {
  await serviceClient().from("job_logs").insert({ project_id, step, message, level: "info" });
}

/** Mídias do editor (fotos e vídeos): limpas, e as fotos também vão para stills (o que ainda usa a lista antiga). */
function midiasDoForm(form: FormData): { midias?: Midia[]; stills?: string[] } {
  const bruto = form.get("midias");
  if (typeof bruto !== "string") return {};
  let ms: Midia[] = [];
  try { ms = limpaMidias(JSON.parse(bruto)); } catch { return {}; }
  return { midias: ms, stills: fotosDe(ms) };
}

const orientacaoDe = (w: number, h: number): "h" | "v" | null => (w > 0 && h > 0 ? (h > w ? "v" : "h") : null);

/**
 * Orientação do vídeo (migration 0028). Só grava se o operador mexeu no campo, para não atropelar o worker:
 *  - "h"/"v": escolhida à mão (orientation_manual = true) — o worker nunca troca;
 *  - "auto": volta a seguir a detectada no vídeo de origem (ou fica em branco até o worker detectar).
 * Sem mexer no campo, um clipe novo enviado à mão serve de detecção enquanto o worker não mediu o vídeo.
 */
function orientacaoDoForm(form: FormData, clipeNovo: boolean): Record<string, unknown> {
  const modo = str(form, "orientation_mode");
  const num = (k: string) => Number(str(form, k) ?? 0) || 0;
  if (!modo) return {};                                   // campo desativado (migration 0028 pendente)
  const detectada = orientacaoDe(num("video_w"), num("video_h"));
  if (modo !== str(form, "orientation_mode_orig")) {
    if (modo === "h" || modo === "v") return { orientation: modo, orientation_manual: true };
    if (modo === "auto") return { orientation: detectada ?? orientacaoDe(num("clip_w"), num("clip_h")), orientation_manual: false };
    return {};
  }
  if (modo === "auto" && clipeNovo && !detectada) {
    const doClipe = orientacaoDe(num("clip_w"), num("clip_h"));
    if (doClipe) return { orientation: doClipe };
  }
  return {};
}

export async function saveProject(form: FormData) {
  const { email } = await requireAdmin();
  const id = String(form.get("id"));
  const intent = String(form.get("intent") || "save"); // save | publish | unpublish
  const db = serviceClient();
  const { data: cur, error: e0 } = await db.from("projects").select("status, slug, video_url, clip_mp4_url, cover_url, frameio_file_id").eq("id", id).single();
  if (e0 || !cur) throw new Error("Projeto não encontrado");

  const results: Results = {};
  for (const k of METRIC_KEYS) { const v = str(form, `r_${k}`); if (v && !isNaN(Number(v))) results[k] = Number(v); }
  const fonte = str(form, "r_fonte"); if (fonte) results.fonte = fonte;

  const title = str(form, "title");
  const patch: Record<string, unknown> = {
    title, slug: str(form, "slug") || (title ? slugify(title) : cur.slug),
    number: str(form, "number"), client: str(form, "client"), category: str(form, "category"),
    subgroup: str(form, "subgroup"), role: str(form, "role"), year: str(form, "year"),
    description: str(form, "description"), video_url: str(form, "video_url") ? cleanUrl(str(form, "video_url")) : null,
    stills: String(form.get("stills") ?? "").split("\n").map(s => s.trim()).filter(Boolean),
    ...midiasDoForm(form),
    featured: form.get("featured") === "on",
    sort_order: str(form, "sort_order") ? Number(form.get("sort_order")) : null,
    results,
  };
  // capa, clipe e ficha técnica: só gravam se mudaram (o worker pode ter trocado a capa enquanto a página estava aberta)
  const mudou = (k: string, orig: string) => (str(form, k) ?? "") !== (str(form, orig) ?? "");
  if (mudou("cover_url", "cover_url_orig")) patch.cover_url = cleanUrl(str(form, "cover_url"));
  if (mudou("clip_mp4_url", "clip_mp4_url_orig")) { patch.clip_mp4_url = cleanUrl(str(form, "clip_mp4_url")); patch.clip_webm_url = null; }
  if (mudou("ficha_tecnica", "ficha_tecnica_orig")) patch.ficha_tecnica = str(form, "ficha_tecnica");
  Object.assign(patch, orientacaoDoForm(form, "clip_mp4_url" in patch));

  // Link do Frame.io não toca no site: o worker baixa o arquivo pela API e troca o "Link do projeto final"
  // pela cópia para a web no R2. Até lá, o vídeo que já estava no projeto continua valendo.
  let frameio: string | null = null;
  if (patch.video_url && patch.video_url !== cur.video_url && isFrameio(String(patch.video_url))) {
    frameio = String(patch.video_url);
    patch.thumb_source_url = frameio;
    if (cur.video_url && !isFrameio(cur.video_url)) patch.video_url = cur.video_url;
  }

  if (intent === "publish") {
    if (cur.status === "processando" || cur.status === "falhou") throw new Error("Só dá para publicar um rascunho pronto.");
    if (!patch.title || !patch.category || !patch.slug) throw new Error("Preencha título e frente antes de publicar.");
    if (!patch.video_url) throw new Error("Falta o link do projeto final: sem ele não dá para publicar.");
    if (isFrameio(String(patch.video_url))) throw new Error("O vídeo do Frame.io ainda está sendo preparado para o site: publique quando ele aparecer no projeto.");
    if (!("cover_url" in patch ? patch.cover_url : cur.cover_url)) throw new Error("Falta a capa.");
    if (!patch.description) throw new Error("Falta a descrição.");
    patch.status = "publicado"; patch.published_at = new Date().toISOString();
  } else if (intent === "unpublish") {
    patch.status = "rascunho";
  }

  // cliente e agência/produtora: acha na tabela marcas (sem diferenciar maiúsculas) ou cadastra
  const cliente = str(form, "client");
  patch.marca_id = cliente ? await marcaPorNome(cliente, "marca") : null;
  for (const k of ["agencia", "produtora"] as const) {
    if (form.has(k)) { const nome = str(form, k); patch[`${k}_id`] = nome ? await marcaPorNome(nome, "agencia") : null; }
  }

  let { error } = await db.from("projects").update(patch).eq("id", id);
  // antes das migrations 0016/0018/0027/0028 essas colunas não existem: salva o resto
  for (const k of ["produtora_id", "agencia_id", "midias", "orientation"]) {
    if (error && error.message.includes(k)) {
      delete patch[k]; if (k === "orientation") delete patch.orientation_manual;
      ({ error } = await db.from("projects").update(patch).eq("id", id));
    }
  }
  if (error) throw new Error(error.code === "23505" ? "Já existe um projeto com esse endereço (slug)." : error.message);
  await log(id, "admin", `${intent === "publish" ? "Publicado" : intent === "unpublish" ? "Despublicado" : "Salvo"} por ${email}`);

  // Automação: link de vídeo novo num projeto sem thumb → gera a thumb sozinho.
  let auto: string | null = null;
  if (frameio || (patch.video_url && patch.video_url !== cur.video_url && !cur.clip_mp4_url && !cur.frameio_file_id)) {
    const r = await queueLink(id, frameio ?? String(patch.video_url), email);
    auto = r === "ok" ? "auto" : r === "espera" ? "espera" : null;
  }
  refresh(String(patch.slug)); if (cur.slug !== patch.slug) refresh(cur.slug);
  if (intent === "preview") redirect(`/previa/${id}`);
  redirect(`/admin/projetos/${id}?ok=${auto ?? intent}`);
}

/** Id da marca com esse nome; cria se não existir (agência nova já entra como agência). */
async function marcaPorNome(nome: string, tipo: "marca" | "agencia"): Promise<string | null> {
  const db = serviceClient();
  const alvo = nome.trim().toLowerCase();
  const { data: achadas, error } = await db.from("marcas").select("id, nome").ilike("nome", nome.trim().replace(/[\\%_]/g, m => "\\" + m));
  if (error) throw new Error(error.message);
  const achada = (achadas ?? []).find(m => String(m.nome).toLowerCase() === alvo);
  if (achada) return achada.id as string;
  let { data: nova, error: e2 } = await db.from("marcas").insert({ nome: nome.trim(), tipo }).select("id").single();
  if (e2 && /tipo/.test(e2.message)) ({ data: nova, error: e2 } = await db.from("marcas").insert({ nome: nome.trim() }).select("id").single());
  if (e2) throw new Error(e2.message);
  revalidatePath("/admin/marcas");
  return (nova?.id as string) ?? null;
}

/** Põe na fila a thumb a partir de um link. Devolve false se já houver uma em andamento. */
async function queueLink(id: string, url: string, email: string) {
  const db = serviceClient();
  const { error } = await db.from("jobs").insert({ project_id: id, kind: "link", payload: { url, requested_by: email } });
  if (error) {
    if (error.code === "23505") return "ocupado"; // já tem thumb sendo gerada para este projeto
    throw new Error(error.message);
  }
  await log(id, "link", `thumb automática pedida a partir de ${url}`);
  // sem acordar o worker, o pedido fica na fila até o próximo ciclo agendado do GitHub (pode levar horas)
  return (await dispatchWorker(`link:${id}`)) ? "ok" : "espera";
}

/** Admin → "Novo projeto a partir de link": cria o rascunho e já manda gerar a thumb. */
export async function createFromLink(form: FormData) {
  const { email } = await requireAdmin();
  const url = cleanUrl(str(form, "url"));
  if (!url) redirect("/admin?erro=link");
  const { data, error } = await serviceClient().from("projects")
    .insert({ status: "processando", source: "link", video_url: url, thumb_source_url: url }).select("id").single();
  if (error) throw new Error(error.message);
  await queueLink(data.id, url, email);
  redirect(`/admin/projetos/${data.id}?ok=link`);
}

/** Página do projeto → "Gerar thumb deste link". */
export async function thumbFromLink(form: FormData) {
  const { email } = await requireAdmin();
  const id = String(form.get("id"));
  const url = cleanUrl(str(form, "url"));
  if (!url) redirect(`/admin/projetos/${id}?erro=link`);
  const db = serviceClient();
  const { data: p } = await db.from("projects").select("video_url").eq("id", id).single();
  await db.from("projects").update({ thumb_source_url: url, ...(p?.video_url ? {} : { video_url: url }) }).eq("id", id);
  const r = await queueLink(id, url, email);
  revalidatePath("/admin");
  redirect(`/admin/projetos/${id}?ok=${r === "ok" ? "link" : r}`);
}

/** Enfileira um trabalho do worker para o projeto (nova thumb, tentar de novo, nova sugestão). */
async function enqueue(id: string, kind: "thumb" | "ingest" | "suggest", label: string) {
  const { email } = await requireAdmin();
  const db = serviceClient();
  const { data: p } = await db.from("projects").select("frameio_file_id, frameio_account_id, status, video_url, thumb_source_url").eq("id", id).single();
  if (!p?.frameio_file_id && !(p?.thumb_source_url || p?.video_url)) throw new Error("Este projeto não tem vídeo de origem (nem Frame.io, nem link).");
  const { error } = await db.from("jobs").insert({
    project_id: id, kind, frameio_file_id: kind === "ingest" ? null : p.frameio_file_id,
    payload: { account_id: p.frameio_account_id, file_id: p.frameio_file_id, requested_by: email },
  });
  if (error) {
    if (error.code === "23505") redirect(`/admin/projetos/${id}?ok=ocupado`);
    throw new Error(error.message);
  }
  if (kind === "ingest") await db.from("projects").update({ status: "processando", error: null }).eq("id", id);
  await log(id, "admin", `${label} pedido por ${email}`);
  const acordou = await dispatchWorker(`${kind}:${id}`);
  revalidatePath("/admin");
  redirect(`/admin/projetos/${id}?ok=${acordou ? kind : "espera"}`);
}

export async function regenerateThumb(form: FormData) { await enqueue(String(form.get("id")), "thumb", "Nova thumb"); }
export async function retryIngest(form: FormData) { await enqueue(String(form.get("id")), "ingest", "Nova tentativa"); }
export async function regenerateSuggestion(form: FormData) { await enqueue(String(form.get("id")), "suggest", "Nova sugestão"); }

export async function createManual() {
  await requireAdmin();
  const { data, error } = await serviceClient().from("projects")
    .insert({ status: "rascunho", source: "manual", title: "Novo projeto" }).select("id").single();
  if (error) throw new Error(error.message);
  redirect(`/admin/projetos/${data.id}`);
}

export async function signOut() {
  await (await sessionClient()).auth.signOut();
  redirect("/admin/login");
}
