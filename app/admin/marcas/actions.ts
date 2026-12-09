"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UA = "PainelPortfolio/1.0 (busca de logos)";
type Falha = { ok: false; erro: string };

/** "https://www.Globo.com/x" → "globo.com". Só domínio válido; o resto vira null. */
function dominio(v: unknown): string | null {
  const s = String(v ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) && s.length <= 120 ? s : null;
}

function refresh() { revalidatePath("/admin/marcas"); revalidatePath("/"); revalidatePath("/sobre"); }

export async function criarMarca(form: FormData) {
  await requireAdmin();
  const nome = String(form.get("nome") ?? "").trim().slice(0, 120);
  if (!nome) return;
  await serviceClient().from("marcas").insert({ nome, site: dominio(form.get("site")), mostrar_no_site: true });
  refresh();
}

export async function salvarMarca(id: string, d: { nome: string; site: string; mostrar_no_site: boolean; ordem: string; tipo?: string }): Promise<{ ok: true } | Falha> {
  await requireAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Marca inválida." };
  const nome = String(d.nome ?? "").trim().slice(0, 120);
  if (!nome) return { ok: false, erro: "O nome não pode ficar vazio." };
  const ordem = String(d.ordem ?? "").trim();
  const { error } = await serviceClient().from("marcas").update({
    nome, site: dominio(d.site), mostrar_no_site: Boolean(d.mostrar_no_site),
    ordem: ordem && !isNaN(Number(ordem)) ? Math.trunc(Number(ordem)) : null,
    ...(["marca", "agencia", "artista"].includes(String(d.tipo)) ? { tipo: d.tipo } : {}),
  }).eq("id", id);
  if (error) return { ok: false, erro: error.code === "23505" ? "Já existe uma marca com esse nome." : "Não consegui salvar." };
  refresh();
  return { ok: true };
}

export async function aprovarLogo(id: string, aprovar: boolean) {
  await requireAdmin();
  if (!UUID.test(id)) return;
  const db = serviceClient();
  if (aprovar) await db.from("marcas").update({ logo_status: "aprovado" }).eq("id", id).not("logo_url", "is", null);
  else await db.from("marcas").update({ logo_status: "pendente", logo_url: null }).eq("id", id);
  refresh();
}

/** Baixa uma imagem de um host esperado e devolve como data-URL (o navegador recorta e converte para PNG). */
async function baixa(url: string, hosts: RegExp): Promise<string | null> {
  let u: URL;
  try { u = new URL(url); } catch { return null; }
  if (u.protocol !== "https:" || !hosts.test(u.hostname)) return null;
  const r = await fetch(u, { signal: AbortSignal.timeout(10000), headers: { "User-Agent": UA } }).catch(() => null);
  if (!r?.ok) return null;
  // depois de redirecionar, o arquivo ainda tem que vir de um host esperado
  try { if (!hosts.test(new URL(r.url).hostname)) return null; } catch { return null; }
  const tipo = (r.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!/^image\/(png|svg\+xml|jpeg|webp)$/.test(tipo)) return null;
  const b = Buffer.from(await r.arrayBuffer());
  return b.length > 0 && b.length <= 5 * 1048576 ? `data:${tipo};base64,${b.toString("base64")}` : null;
}

type BfFormat = { src?: string; format?: string; background?: string | null };
type BfLogo = { type?: string; theme?: string | null; formats?: BfFormat[] };

/** Brandfetch: logo pelo domínio. Precisa de BRANDFETCH_API_KEY na Netlify. */
async function brandfetch(site: string | null, nome: string): Promise<string | null> {
  const key = process.env.BRANDFETCH_API_KEY;
  if (!key) return null;
  let dom = site;
  // sem site cadastrado: tenta descobrir pelo nome (opcional, com BRANDFETCH_CLIENT_ID)
  if (!dom && process.env.BRANDFETCH_CLIENT_ID) {
    const s = await fetch(`https://api.brandfetch.io/v2/search/${encodeURIComponent(nome)}?c=${encodeURIComponent(process.env.BRANDFETCH_CLIENT_ID)}`,
      { signal: AbortSignal.timeout(8000) }).then(r => (r.ok ? r.json() : null)).catch(() => null) as { domain?: string }[] | null;
    dom = dominio(Array.isArray(s) ? s[0]?.domain : null);
  }
  if (!dom) return null;
  const j = await fetch(`https://api.brandfetch.io/v2/brands/domain/${encodeURIComponent(dom)}`, {
    headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(10000),
  }).then(r => (r.ok ? r.json() : null)).catch(() => null) as { logos?: BfLogo[] } | null;
  const logos = Array.isArray(j?.logos) ? j!.logos : [];
  const tipo = (l: BfLogo) => ["logo", "symbol", "icon"].indexOf(l.type ?? "") + 1 || 9;
  const tema = (l: BfLogo) => (l.theme === "dark" ? 0 : 1);   // "dark" = feito para fundo escuro, como o do site
  const fmt = (f: BfFormat) => (f.format === "png" && f.background === "transparent" ? 0 : f.format === "svg" ? 1 : f.format === "png" ? 2 : 3);
  for (const l of [...logos].sort((a, b) => tipo(a) - tipo(b) || tema(a) - tema(b))) {
    for (const f of [...(l.formats ?? [])].sort((a, b) => fmt(a) - fmt(b))) {
      if (f.src) { const d = await baixa(f.src, /(^|\.)brandfetch\.(io|com)$/); if (d) return d; }
    }
  }
  return null;
}

/** Wikimedia: logo oficial (propriedade P154 do Wikidata), sem chave. */
async function wikimedia(nome: string): Promise<string | null> {
  const api = (q: string) => fetch(`https://www.wikidata.org/w/api.php?${q}&format=json`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(8000) })
    .then(r => (r.ok ? r.json() : null)).catch(() => null);
  for (const lang of ["pt", "en"]) {
    const s = await api(`action=wbsearchentities&type=item&limit=5&language=${lang}&uselang=${lang}&search=${encodeURIComponent(nome)}`) as { search?: { id: string }[] } | null;
    for (const it of s?.search ?? []) {
      if (!/^Q\d+$/.test(it.id)) continue;
      const c = await api(`action=wbgetclaims&property=P154&entity=${it.id}`) as { claims?: { P154?: { mainsnak?: { datavalue?: { value?: string } } }[] } } | null;
      const arq = c?.claims?.P154?.[0]?.mainsnak?.datavalue?.value;
      if (typeof arq === "string" && arq) {
        const d = await baixa(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(arq)}?width=800`, /(^|\.)wikimedia\.org$/);
        if (d) return d;
      }
    }
  }
  return null;
}

/** "Buscar logo": Brandfetch (pelo site) → Wikimedia (pelo nome). */
export async function buscarLogo(id: string): Promise<{ ok: true; dataUrl: string; fonte: string } | Falha> {
  await requireAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Marca inválida." };
  const { data: m } = await serviceClient().from("marcas").select("nome, site").eq("id", id).maybeSingle();
  if (!m) return { ok: false, erro: "Marca não encontrada." };
  const bf = await brandfetch(m.site, m.nome);
  if (bf) return { ok: true, dataUrl: bf, fonte: "Brandfetch" };
  const wm = await wikimedia(m.nome);
  if (wm) return { ok: true, dataUrl: wm, fonte: "Wikimedia" };
  return { ok: false, erro: process.env.BRANDFETCH_API_KEY || !m.site
    ? "Não achei o logo automaticamente. Confira o site da marca ou suba o PNG."
    : "Não achei na Wikimedia. Para buscar pelo site, falta a chave BRANDFETCH_API_KEY na Netlify — ou suba o PNG." };
}

/** Host que não pode ser acessado pelo servidor (rede interna, IP direto). */
function hostProibido(h: string): boolean {
  const x = h.toLowerCase().replace(/^\[|\]$/g, "");
  return !x.includes(".") || /^[\d.]+$/.test(x) || x.includes(":") || /(^|\.)(localhost|local|internal|lan|home|arpa)$/.test(x);
}

/** "Colar link": baixa a imagem do endereço que você colou (só imagem, só https, até 5 MB). */
export async function logoDoLink(id: string, link: string): Promise<{ ok: true; dataUrl: string } | Falha> {
  await requireAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Marca inválida." };
  let u: URL;
  try { u = new URL(String(link ?? "").trim()); } catch { return { ok: false, erro: "Link inválido." }; }
  for (let i = 0; i < 4; i++) {
    if (u.protocol !== "https:" || hostProibido(u.hostname)) return { ok: false, erro: "Use um link https de um site público." };
    const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(10000), headers: { "User-Agent": UA, Accept: "image/*" } }).catch(() => null);
    if (!r) return { ok: false, erro: "O site não respondeu." };
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {   // segue o redirecionamento conferindo o destino
      try { u = new URL(r.headers.get("location")!, u); } catch { return { ok: false, erro: "Redirecionamento inválido." }; }
      continue;
    }
    if (!r.ok) return { ok: false, erro: `O site recusou (${r.status}).` };
    const tipo = (r.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!/^image\/(png|svg\+xml|jpeg|webp|gif)$/.test(tipo))
      return { ok: false, erro: "Esse link não é de uma imagem. No logo, clique com o botão direito → “Copiar endereço da imagem” e cole aqui." };
    const tam = Number(r.headers.get("content-length") ?? 0);
    if (tam > 5 * 1048576) return { ok: false, erro: "Imagem maior que 5 MB." };
    const b = Buffer.from(await r.arrayBuffer());
    if (!b.length || b.length > 5 * 1048576) return { ok: false, erro: "Imagem vazia ou maior que 5 MB." };
    return { ok: true, dataUrl: `data:${tipo};base64,${b.toString("base64")}` };
  }
  return { ok: false, erro: "Redirecionamentos demais." };
}

/** Upload do logo (PNG já recortado no navegador): o servidor cria o endereço, o navegador só recebe um token de uso único. */
export async function pedirUploadLogo(id: string): Promise<{ ok: true; path: string; token: string } | Falha> {
  await requireAdmin();
  if (!UUID.test(id)) return { ok: false, erro: "Marca inválida." };
  const path = `marcas/${id}/logo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.png`;
  const { data, error } = await serviceClient().storage.from("media").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, erro: "Não consegui preparar o envio." };
  return { ok: true, path, token: data.token };
}

export async function confirmarLogo(id: string, path: string, status: "automatico" | "aprovado"): Promise<{ ok: true; url: string } | Falha> {
  await requireAdmin();
  const m = UUID.test(id) ? path.match(/^marcas\/([^/]+)\/(logo-[a-z0-9-]+\.png)$/) : null;
  if (!m || m[1] !== id || !["automatico", "aprovado"].includes(status)) return { ok: false, erro: "Arquivo inválido." };
  const db = serviceClient();
  const { data: lista } = await db.storage.from("media").list(`marcas/${id}`, { search: m[2], limit: 5 });
  const f = lista?.find(x => x.name === m[2]);
  const tam = Number((f?.metadata as { size?: number } | undefined)?.size ?? NaN);
  if (!f || !Number.isFinite(tam)) return { ok: false, erro: "Não encontrei o arquivo enviado." };
  if (tam > 1048576) { await db.storage.from("media").remove([path]); return { ok: false, erro: "O logo ficou maior que 1 MB." }; }
  const url = db.storage.from("media").getPublicUrl(path).data.publicUrl;
  await db.from("marcas").update({ logo_url: url, logo_status: status }).eq("id", id);
  refresh();
  return { ok: true, url };
}
