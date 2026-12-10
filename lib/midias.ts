/**
 * Mídias de um projeto (fotos e vídeos de bastidor), na ordem da galeria interna.
 * Sem a coluna midias (antes da migration 0027) ou vazia: as fotos antigas (stills), com as 2 primeiras na home.
 */
export type Midia = { tipo: "foto" | "video"; url: string; poster?: string | null; legenda?: string | null; home?: boolean };

const ehUrl = (v: unknown): v is string => typeof v === "string" && /^(https?:\/\/|\/)/.test(v) && v.length < 600;

export function limpaMidias(v: unknown): Midia[] {
  if (!Array.isArray(v)) return [];
  const out: Midia[] = [];
  const visto = new Set<string>();
  for (const m of v.slice(0, 200)) {
    if (!m || typeof m !== "object") continue;
    const o = m as Record<string, unknown>;
    const tipo = o.tipo === "video" ? "video" : o.tipo === "foto" ? "foto" : null;
    if (!tipo || !ehUrl(o.url) || visto.has(o.url)) continue;
    visto.add(o.url);
    out.push({
      tipo, url: o.url,
      poster: ehUrl(o.poster) ? o.poster : null,
      legenda: typeof o.legenda === "string" && o.legenda.trim() ? o.legenda.trim().slice(0, 200) : null,
      home: tipo === "foto" && o.home !== false,
    });
  }
  return out;
}

export function midiasDe(p: { midias?: unknown; stills?: string[] | null }): Midia[] {
  const ms = limpaMidias(p.midias);
  if (ms.length) return ms;
  return (p.stills ?? []).map((url, i) => ({ tipo: "foto" as const, url, home: i < 2 }));
}

export const fotosDe = (ms: Midia[]) => ms.filter(m => m.tipo === "foto").map(m => m.url);

export type Bloco = { tipo: "texto"; texto: string } | { tipo: "galeria"; midias: Midia[] };

/**
 * Página do projeto: os parágrafos da descrição intercalados com a galeria (fotos e vídeos em grupos),
 * como uma matéria. Sobra de mídia vai no fim.
 */
export function intercalar(descricao: string | null | undefined, ms: Midia[]): Bloco[] {
  const paras = String(descricao ?? "").split(/Ficha técnica:/i)[0].split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
  if (!ms.length) return paras.map(texto => ({ tipo: "texto", texto }));
  if (paras.length <= 1) return [...paras.map(texto => ({ tipo: "texto" as const, texto })), { tipo: "galeria", midias: ms }];
  const grupos = paras.length;                                   // um grupo depois de cada parágrafo
  const tam = Math.max(2, Math.ceil(ms.length / grupos));
  const out: Bloco[] = [];
  let i = 0;
  for (const texto of paras) {
    out.push({ tipo: "texto", texto });
    const g = ms.slice(i, i + tam); i += g.length;
    if (g.length) out.push({ tipo: "galeria", midias: g });
  }
  if (i < ms.length) out.push({ tipo: "galeria", midias: ms.slice(i) });
  return out;
}
