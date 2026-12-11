/**
 * Validação, classificação de origem e agregação dos eventos de audiência própria do site
 * (salvos em public.site_events via POST /api/track e exibidos em /admin/dashboard?aba=acessos).
 */

export const ALLOWED_EVENTS = new Set([
  "pagina_ver",
  "pagina_tempo",
  "projeto_clique",
  "projeto_ver",
  "carrossel_interacao",
  "video_interacao",
  "filtro_projetos",
  "scroll_profundidade",
  "navegacao_clique",
  "saude_site",
]);

export type SiteEventInsert = {
  sessao: string;
  evento: string;
  pagina: string;
  origem: string | null;
  referrer: string | null;
  dispositivo: "celular" | "computador";
  dados: Record<string, string | number | boolean>;
};

export type SiteEventRow = SiteEventInsert & {
  id?: number;
  criado_em: string;
};

const CANAIS_UTM: Record<string, string> = {
  instagram: "Instagram",
  ig: "Instagram",
  whatsapp: "WhatsApp",
  wpp: "WhatsApp",
  zap: "WhatsApp",
  google: "Google",
  youtube: "YouTube",
  yt: "YouTube",
  linkedin: "LinkedIn",
  behance: "Behance",
  facebook: "Facebook",
  fb: "Facebook",
  tiktok: "TikTok",
  twitter: "X / Twitter",
  x: "X / Twitter",
  email: "E-mail",
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Extrai apenas o domínio limpo de um referrer (sem path nem query). */
export function hostDe(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.includes("://") ? url : `https://${url}`);
    return u.hostname.toLowerCase().replace(/^www\./, "") || null;
  } catch {
    return null;
  }
}

/** Classifica por onde o visitante chegou (UTM > referrer externo > Direto). */
export function classificarOrigem(
  referrer: string | null | undefined,
  utmSource: string | null | undefined,
  utmMedium?: string | null,
  siteHost?: string,
): { origem: string; referrerHost: string | null } {
  const refHost = hostDe(referrer);
  const own = siteHost?.toLowerCase().replace(/^www\./, "");
  const externalRef = refHost && refHost !== "localhost" && refHost !== "127.0.0.1" && (!own || (refHost !== own && !refHost.endsWith(`.${own}`)))
    ? refHost
    : null;

  const src = str(utmSource, 60).toLowerCase();
  if (src) {
    const base = CANAIS_UTM[src] ?? src;
    const med = str(utmMedium, 40).toLowerCase();
    return { origem: med ? `${base} (${med})` : base, referrerHost: externalRef };
  }

  if (externalRef) {
    if (externalRef.includes("instagram.com")) return { origem: "Instagram", referrerHost: externalRef };
    if (externalRef.includes("google.")) return { origem: "Google", referrerHost: externalRef };
    if (externalRef === "wa.me" || externalRef.includes("whatsapp.com")) return { origem: "WhatsApp", referrerHost: externalRef };
    if (externalRef.includes("linkedin.com") || externalRef === "lnkd.in") return { origem: "LinkedIn", referrerHost: externalRef };
    if (externalRef.includes("youtube.com") || externalRef === "youtu.be") return { origem: "YouTube", referrerHost: externalRef };
    if (externalRef.includes("behance.net")) return { origem: "Behance", referrerHost: externalRef };
    if (externalRef === "t.co" || externalRef.includes("twitter.com") || externalRef === "x.com") return { origem: "X / Twitter", referrerHost: externalRef };
    if (externalRef.includes("facebook.com") || externalRef === "fb.me") return { origem: "Facebook", referrerHost: externalRef };
    if (externalRef.includes("tiktok.com")) return { origem: "TikTok", referrerHost: externalRef };
    if (externalRef.includes("bing.com")) return { origem: "Bing", referrerHost: externalRef };
    if (externalRef.includes("duckduckgo.com")) return { origem: "DuckDuckGo", referrerHost: externalRef };
    return { origem: externalRef, referrerHost: externalRef };
  }

  return { origem: "Direto", referrerHost: null };
}

/** Valida e sanitiza um evento vindo do navegador antes de gravar no Supabase. */
export function validarEvento(raw: unknown, siteHost?: string): SiteEventInsert | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const evento = str(r.evento, 40);
  if (!ALLOWED_EVENTS.has(evento)) return null;

  const pagina = str(r.pagina, 200);
  if (!pagina.startsWith("/") || pagina.startsWith("/admin")) return null;

  const sessao = str(r.sessao, 64).replace(/[^a-zA-Z0-9_-]/g, "");
  if (sessao.length < 6) return null;

  const dispositivo = r.dispositivo === "celular" ? "celular" : "computador";
  const { origem, referrerHost } = classificarOrigem(
    typeof r.referrer === "string" ? r.referrer : null,
    typeof r.utm_source === "string" ? r.utm_source : null,
    typeof r.utm_medium === "string" ? r.utm_medium : null,
    siteHost,
  );
  const origemFinal = typeof r.origem === "string" && r.origem.trim() ? str(r.origem, 80) : origem;

  const dados: Record<string, string | number | boolean> = {};
  if (r.dados && typeof r.dados === "object" && !Array.isArray(r.dados)) {
    let count = 0;
    for (const [k, v] of Object.entries(r.dados as Record<string, unknown>)) {
      if (count >= 12) break;
      const key = k.slice(0, 40).replace(/[^a-zA-Z0-9_]/g, "");
      if (!key) continue;
      if (typeof v === "string" && v.trim()) { dados[key] = v.trim().slice(0, 200); count++; }
      else if (typeof v === "number" && Number.isFinite(v)) { dados[key] = Math.round(v * 100) / 100; count++; }
      else if (typeof v === "boolean") { dados[key] = v; count++; }
    }
  }

  return {
    sessao,
    evento,
    pagina,
    origem: origemFinal || "Direto",
    referrer: referrerHost,
    dispositivo,
    dados,
  };
}

export type BarraItem = { k: string; v: number; sub?: string };

export type ResumoAcessos = {
  visitas: number;
  sessoes: number;
  tempoMedioSeg: number;
  projetosAbertos: number;
  cliquesProjeto: number;
  interacoesCarrossel: number;
  celularPct: number;
  carrosselMsMedio: number | null;
  porOrigem: BarraItem[];
  paginasMaisVistas: BarraItem[];
  projetosMaisAbertos: BarraItem[];
  cliquesPorVitrine: BarraItem[];
  navegacaoCliques: BarraItem[];
  filtrosMaisUsados: BarraItem[];
  videoResumo: { plays: number; som: number; marcos: Record<25 | 50 | 75 | 100, number>; porProjeto: BarraItem[] };
  scrollMarcos: BarraItem[];
  erros404: BarraItem[];
  errosVideo: BarraItem[];
};

const inc = (m: Map<string, number>, k: string, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
const topOf = (m: Map<string, number>, limit = 10, sub?: (k: string) => string | undefined): BarraItem[] =>
  [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k, v]) => ({ k, v, ...(sub?.(k) ? { sub: sub(k) } : {}) }));

export function fmtDuracao(seg: number): string {
  if (!Number.isFinite(seg) || seg <= 0) return "0s";
  const s = Math.round(seg);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m}m ${r}s` : `${m}m`;
}

/** Agrega os eventos brutos de `site_events` em métricas prontas para o dashboard do admin. */
export function agregarAcessos(rows: SiteEventRow[]): ResumoAcessos {
  const sessoes = new Set<string>();
  const sessaoDisp = new Map<string, "celular" | "computador">();
  const sessaoOrigem = new Map<string, string>();

  let visitas = 0;
  let projetosAbertos = 0;
  let cliquesProjeto = 0;
  let interacoesCarrossel = 0;

  let tempoSoma = 0;
  let tempoQtd = 0;
  const tempoPorPagina = new Map<string, { soma: number; qtd: number }>();

  const paginas = new Map<string, number>();
  const projetos = new Map<string, number>();
  const projetoCliente = new Map<string, string>();
  const vitrines = new Map<string, number>();
  const navCliques = new Map<string, number>();
  const filtros = new Map<string, number>();
  const filtrosZero = new Map<string, number>();

  let videoPlays = 0;
  let videoSom = 0;
  const videoMarcos: Record<25 | 50 | 75 | 100, number> = { 25: 0, 50: 0, 75: 0, 100: 0 };
  const videoPorProjeto = new Map<string, number>();

  const scroll = new Map<number, number>([[25, 0], [50, 0], [75, 0], [100, 0]]);
  const erros404 = new Map<string, number>();
  const errosVideo = new Map<string, number>();
  let carrosselMsSoma = 0;
  let carrosselMsQtd = 0;

  // Ordena do mais antigo para o mais novo para que a 1ª origem da sessão prevaleça.
  const ordered = [...rows].sort((a, b) => a.criado_em.localeCompare(b.criado_em));

  for (const row of ordered) {
    sessoes.add(row.sessao);
    if (!sessaoDisp.has(row.sessao)) sessaoDisp.set(row.sessao, row.dispositivo);
    const d = row.dados ?? {};

    if (row.evento === "pagina_ver") {
      visitas++;
      inc(paginas, row.pagina);
      if (!sessaoOrigem.has(row.sessao)) sessaoOrigem.set(row.sessao, row.origem || "Direto");
    } else if (row.evento === "pagina_tempo") {
      const seg = Number(d.segundos);
      if (Number.isFinite(seg) && seg >= 1 && seg <= 1800) {
        tempoSoma += seg;
        tempoQtd++;
        const cur = tempoPorPagina.get(row.pagina) ?? { soma: 0, qtd: 0 };
        cur.soma += seg; cur.qtd++;
        tempoPorPagina.set(row.pagina, cur);
      }
    } else if (row.evento === "projeto_ver") {
      projetosAbertos++;
      const slug = typeof d.slug === "string" ? d.slug : row.pagina.replace(/^\/projeto\//, "");
      if (slug) {
        inc(projetos, slug);
        if (typeof d.cliente === "string" && d.cliente) projetoCliente.set(slug, d.cliente);
      }
    } else if (row.evento === "projeto_clique") {
      cliquesProjeto++;
      const orig = typeof d.origem === "string" ? d.origem : "outros";
      inc(vitrines, orig);
    } else if (row.evento === "carrossel_interacao") {
      interacoesCarrossel++;
    } else if (row.evento === "navegacao_clique") {
      const loc = typeof d.local === "string" ? d.local : "site";
      const dest = typeof d.destino === "string" ? d.destino : "—";
      inc(navCliques, `${loc} · ${dest}`);
    } else if (row.evento === "filtro_projetos") {
      const f = typeof d.filtro === "string" ? d.filtro : "";
      if (f && d.tipo !== "limpar") {
        inc(filtros, f);
        if (d.resultados === 0) inc(filtrosZero, f);
      }
    } else if (row.evento === "video_interacao") {
      const slug = typeof d.slug === "string" ? d.slug : "vídeo";
      if (d.acao === "play") { videoPlays++; inc(videoPorProjeto, slug); }
      else if (d.acao === "som") { videoSom++; inc(videoPorProjeto, slug); }
      else if (d.acao === "progresso") {
        const m = Number(d.marco);
        if (m === 25 || m === 50 || m === 75 || m === 100) videoMarcos[m]++;
      }
    } else if (row.evento === "scroll_profundidade") {
      const m = Number(d.marco);
      if (scroll.has(m)) scroll.set(m, (scroll.get(m) ?? 0) + 1);
    } else if (row.evento === "saude_site") {
      const det = typeof d.detalhe === "string" ? d.detalhe : "—";
      if (d.tipo === "404") inc(erros404, det);
      else if (d.tipo === "erro_video") inc(errosVideo, det);
      else if (d.tipo === "carrossel_pronto") {
        const ms = Number(d.ms);
        if (Number.isFinite(ms) && ms > 0 && ms < 30000) { carrosselMsSoma += ms; carrosselMsQtd++; }
      }
    }
  }

  const origensMap = new Map<string, number>();
  for (const orig of sessaoOrigem.values()) inc(origensMap, orig);

  let cel = 0;
  for (const disp of sessaoDisp.values()) if (disp === "celular") cel++;
  const celularPct = sessaoDisp.size ? Math.round((cel / sessaoDisp.size) * 100) : 0;

  return {
    visitas,
    sessoes: sessoes.size,
    tempoMedioSeg: tempoQtd ? Math.round(tempoSoma / tempoQtd) : 0,
    projetosAbertos,
    cliquesProjeto,
    interacoesCarrossel,
    celularPct,
    carrosselMsMedio: carrosselMsQtd ? Math.round(carrosselMsSoma / carrosselMsQtd) : null,
    porOrigem: topOf(origensMap, 10),
    paginasMaisVistas: topOf(paginas, 10, p => {
      const t = tempoPorPagina.get(p);
      return t ? `tempo médio ${fmtDuracao(t.soma / t.qtd)}` : undefined;
    }),
    projetosMaisAbertos: topOf(projetos, 10, s => projetoCliente.get(s)),
    cliquesPorVitrine: topOf(vitrines, 8),
    navegacaoCliques: topOf(navCliques, 10),
    filtrosMaisUsados: topOf(filtros, 10, f => {
      const z = filtrosZero.get(f);
      return z ? `${z}× sem resultado` : undefined;
    }),
    videoResumo: {
      plays: videoPlays,
      som: videoSom,
      marcos: videoMarcos,
      porProjeto: topOf(videoPorProjeto, 8),
    },
    scrollMarcos: ([25, 50, 75, 100] as const).map(m => ({ k: `${m}% da página`, v: scroll.get(m) ?? 0 })),
    erros404: topOf(erros404, 8),
    errosVideo: topOf(errosVideo, 8),
  };
}
