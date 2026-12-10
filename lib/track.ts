/**
 * Rastreamento unificado do site público (Google Analytics 4 + Microsoft Clarity).
 * - Nunca dispara em /admin.
 * - Guarda eventos em fila se o script do GA4/Clarity ainda não carregou e envia tudo no flush.
 * - Falhas de terceiros nunca quebram a navegação.
 */

export type Milestone = 25 | 50 | 75 | 100;

export type TrackEvents = {
  projeto_clique: { slug: string; origem: "carrossel" | "memorias" | "galeria" | "selecionados" | "proximo" };
  projeto_ver: { slug: string; categoria?: string; cliente?: string };
  carrossel_interacao: { acao: "arraste" | "seta"; slug?: string };
  video_interacao: { slug: string; local: "projeto" | "bastidores" | "case" | "hero"; acao: "play" | "som" | "progresso"; marco?: Milestone };
  filtro_projetos: { filtro: string; tipo: "categoria" | "setor" | "tag" | "limpar"; resultados: number };
  scroll_profundidade: { pagina: string; marco: Milestone };
  navegacao_clique: { destino: string; local: "hero" | "portas" | "menu" | "redes" | "radio" };
  saude_site: { tipo: "404" | "erro_video" | "carrossel_pronto"; detalhe: string; ms?: number };
};

export type TrackEventName = keyof TrackEvents;
type CleanParams = Record<string, string | number | boolean>;

type TrackingWindow = {
  location?: { pathname?: string };
  gtag?: (...args: unknown[]) => void;
  clarity?: (...args: unknown[]) => void;
};

const MILESTONES: readonly Milestone[] = [25, 50, 75, 100];
const MAX_QUEUE = 50;

let queue: Array<{ name: TrackEventName; params: CleanParams }> = [];

/** Remove chaves vazias/undefined antes de enviar ao GA4/Clarity. */
export function cleanParams(params: Record<string, unknown>): CleanParams {
  const out: CleanParams = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") out[k] = v;
  }
  return out;
}

/** Devolve os marcos (25/50/75/100) atingidos por `ratio` (0..1) que ainda não estão em `sent`. */
export function nextMilestones(ratio: number, sent: Set<Milestone>): Milestone[] {
  if (!Number.isFinite(ratio) || ratio <= 0) return [];
  const pct = ratio * 100;
  const due: Milestone[] = [];
  for (const m of MILESTONES) {
    if (pct >= m && !sent.has(m)) due.push(m);
  }
  return due;
}

function send(w: TrackingWindow, name: TrackEventName, params: CleanParams) {
  try {
    w.gtag?.("event", name, params);
  } catch { /* nunca quebra o site */ }
  try {
    if (w.clarity) {
      w.clarity("event", name);
      if (typeof params.slug === "string") w.clarity("set", "ultimo_projeto", params.slug);
      if (name === "saude_site" && typeof params.tipo === "string") w.clarity("set", `saude_${params.tipo}`, String(params.detalhe ?? ""));
    }
  } catch { /* nunca quebra o site */ }
}

/** Dispara um evento para GA4 e Clarity (ou enfileira até o Analytics carregar). */
export function track<K extends TrackEventName>(name: K, params: TrackEvents[K], win?: TrackingWindow) {
  const w = win ?? (typeof window !== "undefined" ? (window as unknown as TrackingWindow) : undefined);
  if (!w) return;
  if (w.location?.pathname?.startsWith("/admin")) return;
  const clean = cleanParams(params as Record<string, unknown>);
  if (w.gtag || w.clarity) {
    send(w, name, clean);
  } else if (queue.length < MAX_QUEUE) {
    queue.push({ name, params: clean });
  }
}

/** Esvazia os eventos que ocorreram antes de o GA4/Clarity inicializar. */
export function flushTrackQueue(win?: TrackingWindow) {
  const w = win ?? (typeof window !== "undefined" ? (window as unknown as TrackingWindow) : undefined);
  if (!w || (!w.gtag && !w.clarity) || queue.length === 0) return;
  const pending = queue;
  queue = [];
  for (const item of pending) send(w, item.name, item.params);
}

/** Só para testes unitários: limpa a fila interna. */
export function _resetTrackQueue() {
  queue = [];
}
