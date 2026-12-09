"use server";
import { requireAdmin } from "@/lib/admin";
import { vimeoId, youtubeId } from "@/lib/content";
import { serviceClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMITES = {
  capa: { exts: ["webp", "jpg", "png"], max: 2 * 1024 * 1024, nome: "A imagem" },
  still: { exts: ["webp", "jpg", "png"], max: 2 * 1024 * 1024, nome: "A imagem" },
  clipe: { exts: ["mp4"], max: 1024 * 1024, nome: "O clipe" },
} as const;
type Kind = keyof typeof LIMITES;
type Falha = { ok: false; erro: string };

/**
 * Passo 1 do envio: o servidor (já checado como operador) cria o endereço de upload. O navegador só recebe um
 * token de uso único para ESTE arquivo — nenhuma chave do Supabase vai para o navegador.
 */
export async function pedirUpload(id: string, kind: Kind, ext: string): Promise<{ ok: true; path: string; token: string } | Falha> {
  await requireAdmin();
  const lim = LIMITES[kind as Kind];
  if (!UUID.test(id) || !lim || !(lim.exts as readonly string[]).includes(ext)) return { ok: false, erro: "Pedido de envio inválido." };
  const db = serviceClient();
  const { data: p } = await db.from("projects").select("id").eq("id", id).maybeSingle();
  if (!p) return { ok: false, erro: "Projeto não encontrado." };
  const path = `projetos/${id}/${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { data, error } = await db.storage.from("media").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, erro: "Não consegui preparar o envio." };
  return { ok: true, path, token: data.token };
}

/** Passo 2: confere o que foi realmente enviado (tamanho) e devolve o endereço público. Arquivo fora do limite é apagado. */
export async function confirmarUpload(id: string, path: string): Promise<{ ok: true; url: string } | Falha> {
  await requireAdmin();
  const m = UUID.test(id) ? path.match(/^projetos\/([^/]+)\/(capa|still|clipe)-[a-z0-9-]+\.(webp|jpg|png|mp4)$/) : null;
  if (!m || m[1] !== id) return { ok: false, erro: "Arquivo inválido." };
  const lim = LIMITES[m[2] as Kind];
  if (!(lim.exts as readonly string[]).includes(m[3])) return { ok: false, erro: "Formato não aceito." };
  const db = serviceClient(), nome = path.split("/").pop()!;
  const { data: lista } = await db.storage.from("media").list(`projetos/${id}`, { search: nome, limit: 5 });
  const f = lista?.find(x => x.name === nome);
  const tam = Number((f?.metadata as { size?: number } | undefined)?.size ?? NaN);
  if (!f || !Number.isFinite(tam)) return { ok: false, erro: "Não encontrei o arquivo enviado." };
  if (tam > lim.max) {
    await db.storage.from("media").remove([path]);
    return { ok: false, erro: `${lim.nome} tem ${(tam / 1048576).toFixed(1)} MB; o máximo é ${lim.max / 1048576} MB.` };
  }
  return { ok: true, url: db.storage.from("media").getPublicUrl(path).data.publicUrl };
}

/** O endereço (slug) já é de outro projeto? */
export async function slugExiste(slug: string, id: string): Promise<boolean> {
  await requireAdmin();
  const s = String(slug ?? "").slice(0, 120);
  if (!s || !UUID.test(id)) return false;
  const { data } = await serviceClient().from("projects").select("id").eq("slug", s).neq("id", id).limit(1);
  return (data?.length ?? 0) > 0;
}

/** Imagem de capa de um vídeo do YouTube/Vimeo. Só hosts fixos (sem SSRF); devolve data-URL para o navegador converter. */
export async function imagemDoVideo(url: string): Promise<{ ok: true; dataUrl: string } | Falha> {
  await requireAdmin();
  const baixa = async (u: string) => {
    const r = await fetch(u, { signal: AbortSignal.timeout(8000), redirect: "error" }).catch(() => null);
    if (!r?.ok || !(r.headers.get("content-type") ?? "").startsWith("image/")) return null;
    const b = Buffer.from(await r.arrayBuffer());
    return b.length > 0 && b.length <= 5 * 1048576 ? `data:${r.headers.get("content-type")};base64,${b.toString("base64")}` : null;
  };
  const yt = youtubeId(url), vm = vimeoId(url);
  let dataUrl: string | null = null;
  if (yt) dataUrl = (await baixa(`https://i.ytimg.com/vi/${yt}/maxresdefault.jpg`)) ?? (await baixa(`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`));
  else if (vm) {
    const o = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(`https://vimeo.com/${vm}`)}&width=1280`, { signal: AbortSignal.timeout(8000) })
      .then(r => (r.ok ? r.json() : null)).catch(() => null) as { thumbnail_url?: string } | null;
    try {
      const t = o?.thumbnail_url ? new URL(o.thumbnail_url) : null;
      if (t && t.protocol === "https:" && t.hostname.endsWith(".vimeocdn.com")) dataUrl = await baixa(t.toString());
    } catch { /* link inesperado: segue sem imagem */ }
  } else return { ok: false, erro: "A imagem automática só funciona com YouTube e Vimeo. Suba uma imagem ou use “Gerar thumb automática”." };
  return dataUrl ? { ok: true, dataUrl } : { ok: false, erro: "Não consegui buscar a imagem deste vídeo. Suba uma imagem." };
}
