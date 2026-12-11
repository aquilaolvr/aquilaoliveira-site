/**
 * Rastreamento unificado do site público:
 * - Envia para coleta própria (/api/track → Supabase → /admin/dashboard?aba=acessos), sem cookies.
 * - Envia também para Google Analytics 4 (gtag) e Microsoft Clarity (clarity), quando configurados.
 * - Nunca dispara em /admin; falhas de rede/bloqueadores nunca quebram a navegação.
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

/** Remove chaves vazias/undefined antes de enviar. */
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

function getSessionId(): string {
  try {
    const existing = sessionStorage.getItem("ao_sid");
    if (existing) return existing;
    const id = typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 20)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem("ao_sid", id);
    return id;
  } catch {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getAttribution(): { referrer: string; utm_source: string; utm_medium: string } {
  try {
    const sp = new URLSearchParams(window.location.search);
    const utmSource = sp.get("utm_source") || "";
    const utmMedium = sp.get("utm_medium") || "";
    const saved = sessionStorage.getItem("ao_src");
    if (utmSource) {
      const val = { referrer: document.referrer || "", utm_source: utmSource, utm_medium: utmMedium };
      sessionStorage.setItem("ao_src", JSON.stringify(val));
      return val;
    }
    if (saved) return JSON.parse(saved);
    const val = { referrer: document.referrer || "", utm_source: "", utm_medium: "" };
    sessionStorage.setItem("ao_src", JSON.stringify(val));
    return val;
  } catch {
    return { referrer: "", utm_source: "", utm_medium: "" };
  }
}

function sendBeaconToApi(evento: string, dados: CleanParams, pagina?: string) {
  if (typeof window === "undefined" || typeof navigator === "undefined") return;
  const path = pagina || window.location.pathname || "/";
  if (path.startsWith("/admin")) return;
  try {
    const attr = getAttribution();
    const dispositivo = window.matchMedia?.("(max-width: 820px), (hover: none)").matches ? "celular" : "computador";
    const body = JSON.stringify({
      sessao: getSessionId(),
      evento,
      pagina: path,
      referrer: attr.referrer || undefined,
      utm_source: attr.utm_source || undefined,
      utm_medium: attr.utm_medium || undefined,
      dispositivo,
      dados,
    });
    if (typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  } catch { /* nunca quebra o site */ }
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

/** Dispara um evento para /api/track (painel próprio) + GA4 e Clarity. */
export function track<K extends TrackEventName>(name: K, params: TrackEvents[K], win?: TrackingWindow) {
  const w = win ?? (typeof window !== "undefined" ? (window as unknown as TrackingWindow) : undefined);
  if (!w) return;
  if (w.location?.pathname?.startsWith("/admin")) return;
  const clean = cleanParams(params as Record<string, unknown>);
  if (!win) sendBeaconToApi(name, clean);
  if (w.gtag || w.clarity) {
    send(w, name, clean);
  } else if (queue.length < MAX_QUEUE) {
    queue.push({ name, params: clean });
  }
}

/** Eventos internos de página (visita e tempo ativo) enviados apenas para a coleta própria (/api/track). */
export function trackPageMetric(evento: "pagina_ver" | "pagina_tempo", dados: CleanParams = {}, pagina?: string) {
  sendBeaconToApi(evento, dados, pagina);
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
