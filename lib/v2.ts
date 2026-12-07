import content from "./site-content.json";
import type { Project } from "./types";

/**
 * Vídeo principal da home (corte de 1 a 1min30 dos melhores trabalhos).
 * Quando o editor entregar, salve em public/media/video/reel-principal.mp4 (e o poster em
 * public/media/images/reel-principal.webp) e mude `ready` para true. Enquanto isso, a home passa pelos clipes atuais.
 */
export const MAIN_REEL = { ready: false, src: "/media/video/reel-principal.mp4", poster: "/media/images/reel-principal.webp" };

/** Fotos de bastidor e o trabalho de cada uma (lib/site-content.json → set, mais as fotos de palco). */
const EXTRA = [
  { img: "/media/images/hero-home.webp", to: "sobre", label: "Áquila Oliveira" },
  { img: "/media/images/palco2.webp", to: "afropunk-2026" },
  { img: "/media/images/afropunk1.webp", to: "afropunk-2026" },
];

export type V2Photo = { img: string; href: string; label: string; cta: string };

/** Liga cada foto ao trabalho; se o trabalho ainda não está publicado, a foto leva à galeria. */
export function setPhotos(published: Project[]): V2Photo[] {
  const bySlug = new Map(published.map(p => [p.slug, p]));
  const set = (content.set as { img: string; to: string; label?: string }[]).concat(EXTRA);
  return set.map(s => {
    const p = bySlug.get(s.to);
    if (p) return { img: s.img, href: `/projeto/${p.slug}`, label: s.label ?? p.title ?? "", cta: "Ver projeto" };
    return { img: s.img, href: "/v2/trabalhos", label: s.label ?? "Bastidores", cta: "Ver trabalhos" };
  });
}

/** 1234567 → "1,2 mi"; 45300 → "45,3 mil"; 812 → "812". */
export function fmtViews(n: number | null | undefined): string | null {
  if (typeof n !== "number" || !isFinite(n) || n <= 0) return null;
  const f = (x: number) => new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(x);
  if (n >= 1e6) return `${f(n / 1e6)} mi`;
  if (n >= 1e3) return `${f(n / 1e3)} mil`;
  return String(n);
}

/** Soma das views de todos os trabalhos publicados (para o número grande da home). */
export function totalViews(ps: Project[]): number {
  return ps.reduce((s, p) => s + (typeof p.results?.views === "number" ? p.results.views : 0), 0);
}
