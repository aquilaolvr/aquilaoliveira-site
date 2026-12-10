/**
 * Endereço da mídia do site (Cloudflare R2, servido por media.aquilaoliveira.com).
 *
 * - Arquivos gerados pelo worker e pelo painel: URL completa no banco (https://media.aquilaoliveira.com/projects/…).
 * - Arquivos fixos que viviam em public/media: no R2 ficam sob /site/ (public/media/images/x.webp → /site/images/x.webp).
 *   Todo "/media/…" do código e dos dados vira a URL do R2 (NEXT_PUBLIC_MEDIA_URL troca o domínio, se precisar).
 *   A pasta public/media saiu do repositório: para pôr um arquivo fixo novo, suba no R2 em site/<caminho>.
 */
export const MEDIA_HOST = "media.aquilaoliveira.com";
export const MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL || `https://${MEDIA_HOST}`).replace(/\/$/, "");

/** "/media/x" → "<MEDIA_URL>/site/x" quando o R2 está ligado; qualquer outro endereço passa direto. */
export function mediaSrc(src: string): string;
export function mediaSrc(src: string | null | undefined): string | null | undefined;
export function mediaSrc(src: string | null | undefined) {
  if (!src || !MEDIA_URL || !src.startsWith("/media/")) return src;
  return `${MEDIA_URL}/site/${src.slice("/media/".length)}`;
}

/** URL do domínio de mídia (R2)? */
export const isMediaHost = (src: string) => src.startsWith(`https://${MEDIA_HOST}/`) || (!!MEDIA_URL && src.startsWith(`${MEDIA_URL}/`));

/**
 * O next/image pode otimizar (redimensionar, AVIF/WebP)? Só os nossos arquivos (R2).
 * Links de terceiros (YouTube, Vimeo…) vão direto, sem passar pelo otimizador.
 */
export const canOptimize = (src: string) => src.startsWith("/media/") || isMediaHost(src);

const URL_FIELDS = ["cover_url", "clip_mp4_url", "clip_webm_url", "clip_v_mp4_url", "clip_v_webm_url", "video_url"] as const;

/** Aplica mediaSrc em todos os campos de mídia de um projeto (banco ou seed). */
export function withMedia<T extends { stills?: string[] | null }>(p: T): T {
  if (!MEDIA_URL) return p;
  const out: Record<string, unknown> = { ...p };
  for (const k of URL_FIELDS) if (typeof out[k] === "string") out[k] = mediaSrc(out[k] as string);
  if (Array.isArray(p.stills)) out.stills = p.stills.map(s => mediaSrc(s));
  const ms = (p as { midias?: unknown }).midias;
  if (Array.isArray(ms)) out.midias = ms.map(m => (m && typeof m === "object"
    ? { ...m, url: typeof m.url === "string" ? mediaSrc(m.url) : m.url, ...(typeof m.poster === "string" ? { poster: mediaSrc(m.poster) } : {}) } : m));
  return out as T;
}
