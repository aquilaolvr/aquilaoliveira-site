import content from "./site-content.json";
import type { Project } from "./types";

/**
 * Vídeo principal da home (corte de 1 a 1min30 dos melhores trabalhos).
 * Quando o editor entregar, salve em public/media/video/reel-principal.mp4 (e o poster em
 * public/media/images/reel-principal.webp) e mude `ready` para true. Enquanto isso, a home passa pelos clipes atuais.
 */
export const MAIN_REEL = { ready: false, src: "/media/video/reel-principal.mp4", poster: "/media/images/reel-principal.webp" };

/** Trabalhos que não aparecem na página inicial (continuam em /trabalhos). */
export const HOME_HIDE = ["hiperideal", "salesiano"];

/**
 * Ordem da página inicial: o que está aqui vem primeiro (VTs atuais e com movimento), o resto segue a ordem do portfólio.
 * Padrão de formato:
 *  - tela em pé (celular): prévias verticais primeiro, sem cortar a imagem;
 *  - tela deitada (computador): só material horizontal (YouTube, VTs). Trabalho vertical de origem aparece só no carrossel.
 */
export const HOME_ORDER = [
  "afropunk-experience-2026", "afropunk-brasil", "festival-de-verao", "alfao-pedrvso-bem-quisto", "alfao-rv",
  "o-encontro-2026", "olodum", "sesi-escola-de-herois-2026", "cortejo-da-independencia-2026", "mosaico-baiano",
];

/** Projetos da página inicial: sem os escondidos e na ordem de HOME_ORDER. */
export function homeProjects(all: Project[]): Project[] {
  const rank = (p: Project) => { const k = HOME_ORDER.indexOf(p.slug); return k < 0 ? HOME_ORDER.length : k; };
  return all.filter(p => !HOME_HIDE.includes(p.slug))
    .map((p, n) => ({ p, n })).sort((a, b) => rank(a.p) - rank(b.p) || a.n - b.n).map(x => x.p);
}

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
    return { img: s.img, href: "/trabalhos", label: s.label ?? "Bastidores", cta: "Ver trabalhos" };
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

/**
 * Números da home ("esqueleto" para validar). Ordem pensada para quem contrata:
 * alcance comprovado → volume e recorrência → experiência → agilidade de entrega.
 * `fonte` diz de onde o número vem; `validado: false` = número informado, ainda sem conferência
 * (troque para true quando bater com YouTube Studio / contratos). Edite aqui e a home atualiza.
 */
export const HIGHLIGHTS: { valor: string; rotulo: string; fonte: string; validado: boolean }[] = [
  { valor: "+98 mi", rotulo: "de views em videoclipes", fonte: "soma das views no YouTube dos clipes com crédito na ficha técnica", validado: false },
  { valor: "+34", rotulo: "projetos culturais, trabalhos e aftermovies", fonte: "portfólio (inclui trabalhos ainda sem thumb no site)", validado: false },
  { valor: "+10 anos", rotulo: "de direção criativa e audiovisual em Salvador", fonte: "apresentação SESI 2026", validado: true },
  { valor: "5 edições", rotulo: "do AFROPUNK Brasil, de 2022 a 2026", fonte: "portfólio", validado: true },
  { valor: "No mesmo dia", rotulo: "cobertura com entrega para marcas e festivais", fonte: "portfólio: Budweiser, Seda, UniFTC, Bloco da Anitta", validado: true },
];

/**
 * Rádio do site. Por enquanto toca uma playlist do YouTube (cole o link ou o ID em `youtubePlaylist`).
 * No futuro: liste as suas trilhas em `tracks` (arquivos em public/media/audio/) e elas têm prioridade.
 * Navegadores só deixam tocar som depois do primeiro clique/toque do visitante: a rádio começa nesse momento.
 */
export const RADIO: { youtubePlaylist: string; tracks: { src: string; title: string }[] } = {
  youtubePlaylist: "https://youtube.com/playlist?list=PLOWI2mQMQmYc", // R&B, hip-hop e neo soul
  tracks: [],
};
