import type { Project } from "./types";

/** Os 3 filtros principais (em evidência) e as frentes que ficam no "+ Mais". */
export const MAIN_FILTERS: { key: string; label: string }[] = [
  { key: "tv", label: "TV & Videoclipes" },
  { key: "eventos", label: "Eventos & Festivais" },
  { key: "publicidade", label: "Publicidade & Institucional" },
];
export const MORE_FILTERS: { key: string; label: string }[] = [
  { key: "politica", label: "Comunicação Política" },
];

/**
 * O que o Áquila faz: as mesmas categorias de serviço do formulário de orçamento.
 * Cada projeto ganha as etiquetas cujas regras batem com a função, o subgrupo ou a descrição.
 * Ordem = ordem de exibição.
 */
export const TAGS: { key: string; label: string; test: (p: Project, txt: string) => boolean }[] = [
  { key: "video", label: "Vídeo (institucional, comercial ou videoclipe)",
    test: (p, t) => ["clipe", "marcas", "doc", "publico", "politica"].includes(p.subgroup ?? "") || /videoclipe|institucional|conte[úu]do de marca|comercial|campanha|document[áa]rio|v[íi]deo de lan[çc]amento/.test(t) },
  { key: "cobertura", label: "Cobertura de evento",
    test: (p, t) => p.subgroup === "cobertura" || /cobertura|aftermovie|p[óo]s-evento|mesmo dia|v[íi]deos de palco|real time|tempo real/.test(t) },
  { key: "foto", label: "Foto", test: (_p, t) => /\bfoto|fotografia/.test(t) },
  { key: "edicao", label: "Edição e finalização", test: (p, t) => p.subgroup === "televisao" || /edi[çc][ãa]o|montagem|finaliza[çc][ãa]o|programa|mat[ée]rias para tv|vts? para/.test(t) },
  { key: "motion", label: "Motion design / design gráfico", test: (_p, t) => /anima[çc][ãa]o|motion|design|gr[áa]fic/.test(t) },
  { key: "projecao", label: "Projeção mapeada / VJ / telas de espetáculo", test: (_p, t) => /proje[çc][ãa]o|mapead|\bvj\b|telas|cenografia/.test(t) },
  { key: "gestao", label: "Gestão operacional de produção", test: (_p, t) => /gest[ãa]o|coordena|produ[çc][ãa]o audiovisual|dire[çc][ãa]o (da equipe|de conte[úu]do)|estrat[ée]gia|mandato/.test(t) },
  { key: "locucao", label: "Locução", test: (_p, t) => /locu[çc][ãa]o/.test(t) },
];

export function tagsOf(p: Project): string[] {
  const txt = `${p.role ?? ""} ${p.client ?? ""} ${p.description ?? ""}`.toLowerCase();
  return TAGS.filter(t => t.test(p, txt)).map(t => t.key);
}

export const CAT_EMOJI: Record<string, string> = { tv: "📺", eventos: "🎪", publicidade: "🎬", politica: "🗳️" };
