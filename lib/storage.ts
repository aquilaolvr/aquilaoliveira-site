/**
 * Armazenamento dos arquivos que o painel sobe (fotos, logos, capas, clipes).
 *
 * Com as variáveis R2_* no servidor, tudo vai para o Cloudflare R2 (servido em MEDIA_URL). Sem elas, cai no bucket
 * "media" do Supabase Storage, como antes. SÓ PARA O SERVIDOR: usa as chaves do R2 e a service role do Supabase.
 *
 * O envio é em dois passos, sem nenhuma chave chegar ao navegador:
 *   1. prepararEnvio(path) → link assinado de uso curto (R2) ou token de uso único (Supabase);
 *   2. o navegador sobe o arquivo direto (lib/envio.ts) e o servidor confere com tamanhoEnviado(path).
 */
import { assinarR2, r2Config } from "./r2";
import { MEDIA_URL } from "./media";
import { serviceClient } from "./supabase/server";

const BUCKET_SB = "media";
const SB_PUBLIC = "/storage/v1/object/public/media/";
export const CACHE_LONG = "public, max-age=31536000, immutable";

/** O painel está mandando para o R2? */
export const usaR2 = () => r2Config() !== null;

/** Destino do envio para o navegador: link assinado (R2) ou token do Supabase. */
export type Envio = { path: string; putUrl?: string; token?: string };

// ---------- API usada pelas actions do painel ----------

/** Passo 1: prepara o envio de `path` (ex.: "galeria/foto-x.webp"). */
export async function prepararEnvio(path: string): Promise<Envio | null> {
  if (usaR2()) return { path, putUrl: assinarR2("PUT", path, { presign: true, expira: 600 }).url };
  const { data, error } = await serviceClient().storage.from(BUCKET_SB).createSignedUploadUrl(path);
  return error || !data ? null : { path, token: data.token };
}

/** Passo 2: tamanho do arquivo que chegou (null = não chegou). */
export async function tamanhoEnviado(path: string): Promise<number | null> {
  if (usaR2()) {
    const { url, headers } = assinarR2("HEAD", path);
    const r = await fetch(url, { method: "HEAD", headers, cache: "no-store" }).catch(() => null);
    const tam = Number(r?.ok ? r.headers.get("content-length") : NaN);
    return Number.isFinite(tam) ? tam : null;
  }
  const i = path.lastIndexOf("/"), pasta = path.slice(0, i), nome = path.slice(i + 1);
  const { data } = await serviceClient().storage.from(BUCKET_SB).list(pasta, { search: nome, limit: 5 });
  const f = data?.find(x => x.name === nome);
  const tam = Number((f?.metadata as { size?: number } | undefined)?.size ?? NaN);
  return f && Number.isFinite(tam) ? tam : null;
}

/** Apaga um arquivo enviado pelo painel. Falha em silêncio (o arquivo órfão não quebra nada). */
export async function apagarArquivo(path: string): Promise<void> {
  if (usaR2()) {
    const { url, headers } = assinarR2("DELETE", path);
    await fetch(url, { method: "DELETE", headers }).catch(() => null);
    return;
  }
  await serviceClient().storage.from(BUCKET_SB).remove([path]);
}

/** Endereço público do arquivo. */
export function urlPublica(path: string): string {
  if (usaR2()) return `${MEDIA_URL || "https://media.aquilaoliveira.com"}/${path}`;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}${SB_PUBLIC}${path}`;
}

/** Caminho (ex.: "galeria/foto-x.webp") de uma URL que o painel gerou — no R2 ou no Supabase. Senão null. */
export function caminhoDaUrl(url: string): string | null {
  const u = String(url ?? "");
  const sb = u.split(SB_PUBLIC);
  if (sb.length === 2 && u.startsWith(String(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "\0"))) return sb[1];
  for (const base of new Set([MEDIA_URL, "https://media.aquilaoliveira.com"].filter(Boolean))) {
    if (u.startsWith(base + "/")) return u.slice(base.length + 1);
  }
  return null;
}
