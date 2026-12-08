"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, slugify } from "@/lib/admin";
import { serviceClient, sessionClient } from "@/lib/supabase/server";
import { dispatchWorker } from "@/lib/worker";
import type { Results } from "@/lib/types";

const METRIC_KEYS = ["views", "alcance", "impressoes", "publico", "curtidas", "comentarios", "compartilhamentos", "salvamentos"] as const;
const str = (f: FormData, k: string) => { const v = String(f.get(k) ?? "").trim(); return v || null; };

/** Aceita só http(s) — o resto o worker confere de novo antes de baixar. */
function cleanUrl(v: string | null): string | null {
  if (!v) return null;
  try { const u = new URL(v); return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null; } catch { return null; }
}

function refresh(slug?: string | null) {
  revalidatePath("/"); revalidatePath("/trabalhos");
  if (slug) revalidatePath(`/projeto/${slug}`);
  revalidatePath("/admin");
}

async function log(project_id: string, step: string, message: string) {
  await serviceClient().from("job_logs").insert({ project_id, step, message, level: "info" });
}

export async function saveProject(form: FormData) {
  const { email } = await requireAdmin();
  const id = String(form.get("id"));
  const intent = String(form.get("intent") || "save"); // save | publish | unpublish
  const db = serviceClient();
  const { data: cur, error: e0 } = await db.from("projects").select("status, slug, video_url, clip_mp4_url, frameio_file_id").eq("id", id).single();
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
    featured: form.get("featured") === "on",
    sort_order: str(form, "sort_order") ? Number(form.get("sort_order")) : null,
    results,
  };

  if (intent === "publish") {
    if (cur.status === "processando" || cur.status === "falhou") throw new Error("Só dá para publicar um rascunho pronto.");
    if (!patch.title || !patch.category || !patch.slug) throw new Error("Preencha título e frente antes de publicar.");
    if (!patch.video_url) throw new Error("Sem link do projeto final: preencha o link do vídeo completo antes de publicar.");
    patch.status = "publicado"; patch.published_at = new Date().toISOString();
  } else if (intent === "unpublish") {
    patch.status = "rascunho";
  }

  const { error } = await db.from("projects").update(patch).eq("id", id);
  if (error) throw new Error(error.code === "23505" ? "Já existe um projeto com esse endereço (slug)." : error.message);
  await log(id, "admin", `${intent === "publish" ? "Publicado" : intent === "unpublish" ? "Despublicado" : "Salvo"} por ${email}`);

  // Automação: link de vídeo novo num projeto sem thumb → gera a thumb sozinho.
  let auto = false;
  if (patch.video_url && patch.video_url !== cur.video_url && !cur.clip_mp4_url && !cur.frameio_file_id) {
    auto = await queueLink(id, String(patch.video_url), email);
  }
  refresh(String(patch.slug)); if (cur.slug !== patch.slug) refresh(cur.slug);
  redirect(`/admin/projetos/${id}?ok=${auto ? "auto" : intent}`);
}

/** Painel → botão Publicar da lista. Mesmas regras do formulário do projeto. */
export async function publishProject(form: FormData) {
  const { email } = await requireAdmin();
  const id = String(form.get("id"));
  const db = serviceClient();
  const { data: p } = await db.from("projects").select("status, slug, title, category, video_url").eq("id", id).single();
  if (!p) throw new Error("Projeto não encontrado");
  if (p.status !== "rascunho") throw new Error("Só dá para publicar um rascunho pronto.");
  if (!p.video_url) throw new Error("Sem link do projeto final: preencha o link do vídeo completo antes de publicar.");
  if (!p.title || !p.category || !p.slug) throw new Error("Preencha título e frente antes de publicar.");
  const { error } = await db.from("projects").update({ status: "publicado", published_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error(error.message);
  await log(id, "admin", `Publicado por ${email}`);
  refresh(p.slug);
  redirect("/admin");
}

/** Põe na fila a thumb a partir de um link. Devolve false se já houver uma em andamento. */
async function queueLink(id: string, url: string, email: string) {
  const db = serviceClient();
  const { error } = await db.from("jobs").insert({ project_id: id, kind: "link", payload: { url, requested_by: email } });
  if (error) {
    if (error.code === "23505") return false; // já tem thumb sendo gerada para este projeto
    throw new Error(error.message);
  }
  await log(id, "link", `thumb automática pedida a partir de ${url}`);
  await dispatchWorker(`link:${id}`);
  return true;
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
  const ok = await queueLink(id, url, email);
  revalidatePath("/admin");
  redirect(`/admin/projetos/${id}?ok=${ok ? "link" : "ocupado"}`);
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
  await dispatchWorker(`${kind}:${id}`);
  revalidatePath("/admin");
  redirect(`/admin/projetos/${id}?ok=${kind}`);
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
