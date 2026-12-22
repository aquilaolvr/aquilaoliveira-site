import { midiasDe } from "./midias";
import content from "./site-content.json";
import type { Project } from "./types";
import { mediaSrc } from "./media";

/**
 * Vídeo principal da home (corte de 1 a 1min30 dos melhores trabalhos).
 * Quando o editor entregar, suba no R2 em site/video/reel-principal.mp4 (e o poster em
 * site/images/reel-principal.webp) e mude `ready` para true. Enquanto isso, a home passa pelos clipes atuais.
 */
/**
 * Abertura da home. Troque aqui para testar:
 *  - "centro": clipes curtos em tela cheia, ÁQUILA pequeno no meio e um botão para os trabalhos;
 *  - "preta": tela preta só com a frase do topo e o nome ÁQUILA;
 *  - "video": clipes ao fundo, nome grande embaixo, legenda e botão de som.
 */
export const HERO_MODE: "centro" | "preta" | "video" = "centro";

export const MAIN_REEL = { ready: false, src: mediaSrc("/media/video/reel-principal.mp4"), poster: mediaSrc("/media/images/reel-principal.webp") };

/** Prévias com letreiro gravado na imagem e sem fonte para um corte limpo: ficam fora da abertura (continuam na lista e em /projetos). */
export const HERO_SKIP = ["festa-literaria-negra-e-indigena", "festival-de-verao-uniftc"];

/**
 * Festivais: na página inicial ficam só no carrossel colorido (Destaques), com o VT de divulgação original,
 * letreiro e tudo. Fora da abertura e da lista de projetos da home (continuam em /projetos).
 */
export const FESTIVAIS = [
  "afropunk-experience-2026", "afropunk-brasil", "afropunk-2026", "afropunk-brasil-direcao-de-conteudo",
  "festival-de-verao", "festival-de-verao-uniftc", "festa-literaria-negra-e-indigena",
];
/**
 * Carrossel colorido da home (Destaques): só vídeo em movimento — animação, festival, VT com letreiro.
 * Cada cartão leva ao projeto (`slug`). Foto parada não entra aqui: vai para o carrossel de fotos (No set).
 * Para trocar, mude a lista: o vídeo fica no R2 em site/video e a capa (para o celular) em site/images/projetos.
 */
export type CarrosselItem = { slug: string; title: string; client: string; role: string; year: string; video: string; cover: string };
const VT = (n: string) => ({ video: mediaSrc(`/media/video/${n}.mp4`), cover: mediaSrc(`/media/images/projetos/${n}.webp`) });
export const CARROSSEL: CarrosselItem[] = [
  { slug: "afropunk-experience-2026", title: "AFROPUNK Experience Rio", client: "AFROPUNK · IDW", role: "VT de divulgação", year: "2026", ...VT("vt-afropunk-rio") },
  { slug: "festival-de-verao", title: "Festival de Verão — Ivete Sangalo", client: "Gamboa / Bahia Eventos", role: "VT clipão para TV", year: "2025", ...VT("vt-fv25-ivete") },
  { slug: "afropunk-brasil", title: "AFROPUNK Brasil", client: "AFROPUNK · Salvador", role: "Animação gráfica de pré-divulgação", year: "", ...VT("vt-afropunk-brasil-2025") },
  { slug: "festival-de-verao", title: "Festival de Verão — Clipão", client: "Gamboa / Bahia Eventos", role: "Animação gráfica para TV", year: "2023", ...VT("vt-fv23-clipao") },
  { slug: "afropunk-experience-2026", title: "AFROPUNK Experience Recife", client: "AFROPUNK · IDW", role: "VT de divulgação", year: "2026", ...VT("vt-afropunk-recife") },
  { slug: "festival-de-verao", title: "Festival de Verão — Léo Santana", client: "Gamboa / Bahia Eventos", role: "VT clipão para TV", year: "2025", ...VT("vt-fv25-leo") },
  { slug: "festival-de-verao", title: "Festival de Verão — Abertura", client: "Gamboa / Bahia Eventos", role: "Abertura de campanha (9:16)", year: "2025",
    video: mediaSrc("/media/video/festival-de-verao-v.mp4"), cover: mediaSrc("/media/images/projetos/03-01-frame-hd.webp") },
  { slug: "festival-de-verao-uniftc", title: "Festival de Verão · UniFTC", client: "UniFTC", role: "Cobertura com entrega no mesmo dia", year: "2023",
    video: mediaSrc("/media/video/festival-de-verao-uniftc.mp4"), cover: mediaSrc("/media/images/projetos/03-05-frame.webp") },
];

/** Trabalhos que não aparecem na página inicial (continuam em /projetos). */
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

/**
 * Prévia do projeto por formato. Trabalho vertical de origem (orientation "v") guarda a prévia em pé no mesmo
 * campo das outras (clip_mp4_url): ela só vale como vertical, para nunca aparecer cortada em 16:9.
 */
export function clipesDe(p: Project): { h?: string; v?: string } {
  const clip = p.clip_mp4_url ?? p.clip_webm_url ?? undefined;
  const v = p.clip_v_mp4_url ?? p.clip_v_webm_url ?? undefined;
  return p.orientation === "v" ? { v: v ?? clip } : { h: clip, v };
}

/** Projetos da página inicial: sem os escondidos e na ordem de HOME_ORDER. */
export function homeProjects(all: Project[]): Project[] {
  const rank = (p: Project) => { const k = HOME_ORDER.indexOf(p.slug); return k < 0 ? HOME_ORDER.length : k; };
  return all.filter(p => !HOME_HIDE.includes(p.slug))
    .map((p, n) => ({ p, n })).sort((a, b) => rank(a.p) - rank(b.p) || a.n - b.n).map(x => x.p);
}

/** Fotos de bastidor e o trabalho de cada uma (lib/site-content.json → set, mais as fotos de palco). */
const EXTRA = [
  { img: mediaSrc("/media/images/hero-home.webp"), to: "sobre", label: "Áquila Oliveira" },
  { img: mediaSrc("/media/images/palco2.webp"), to: "afropunk-2026" },
  { img: mediaSrc("/media/images/afropunk1.webp"), to: "afropunk-2026" },
  { img: mediaSrc("/media/images/projetos/03-04-palco.webp"), to: "afropunk-2026" },
];

export type V2Photo = { img: string; href: string; label: string; cta: string };

export type FotoLivre = { url: string; legenda: string | null };

/**
 * Fotos da galeria. Regra: primeiro as fotos internas (stills) dos projetos publicados, até 2 por projeto,
 * cada uma levando ao seu projeto; depois as fotos livres (painel → Fotos); por fim as fotos de bastidor fixas.
 */
export function setPhotos(published: Project[], livres: FotoLivre[] = []): V2Photo[] {
  const bySlug = new Map(published.map(p => [p.slug, p]));
  const out: V2Photo[] = [];
  const visto = new Set<string>();
  const add = (f: V2Photo) => { if (f.img && !visto.has(f.img)) { visto.add(f.img); out.push(f); } };
  // fotos marcadas "Home" no editor (até 3 por projeto); sem mídias cadastradas, as 2 primeiras fotos
  for (const p of published) for (const m of midiasDe(p).filter(m => m.tipo === "foto" && m.home !== false).slice(0, 3))
    add({ img: m.url, href: `/projeto/${p.slug}`, label: p.title ?? "", cta: "Ver projeto" });
  for (const f of livres) add({ img: f.url, href: "/projetos", label: f.legenda || "Bastidores", cta: "Ver projetos" });
  const set = (content.set as { img: string; to: string; label?: string }[]).map(s => ({ ...s, img: mediaSrc(s.img) })).concat(EXTRA);
  for (const s of set) {
    const p = bySlug.get(s.to);
    add(p ? { img: s.img, href: `/projeto/${p.slug}`, label: s.label ?? p.title ?? "", cta: "Ver projeto" }
      : { img: s.img, href: "/projetos", label: s.label ?? "Bastidores", cta: "Ver projetos" });
  }
  return out.slice(0, 48);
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
 * No futuro: liste as suas trilhas em `tracks` (arquivos no R2 em site/audio/) e elas têm prioridade.
 * Navegadores só deixam tocar som depois do primeiro clique/toque do visitante: a rádio começa nesse momento.
 */
export const RADIO: { youtubePlaylist: string; tracks: { src: string; title: string }[] } = {
  youtubePlaylist: "https://youtube.com/playlist?list=PLOWI2mQMQmYc", // R&B, hip-hop e neo soul
  tracks: [],
};
