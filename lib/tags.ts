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

/** Tudo o que o Áquila faz, como etiquetas de vitrine. Ordem = ordem de exibição. */
export const TAGS: { key: string; label: string; test: (p: Project, txt: string) => boolean }[] = [
  { key: "direcao", label: "Direção", test: (_p, t) => /dire[çc][ãa]o/.test(t) },
  { key: "edicao", label: "Edição & Montagem", test: (_p, t) => /edi[çc][ãa]o|montagem/.test(t) },
  { key: "motion", label: "Motion & Animação", test: (_p, t) => /anima[çc][ãa]o|design/.test(t) },
  { key: "captacao", label: "Captação", test: (_p, t) => /capta[çc][ãa]o|realizador|produ[çc][ãa]o audiovisual/.test(t) },
  { key: "videoclipe", label: "Videoclipe", test: p => p.subgroup === "clipe" },
  { key: "televisao", label: "Televisão", test: (p, t) => p.subgroup === "televisao" || /para tv|televis[ãa]o|programa/.test(t) },
  { key: "tempo-real", label: "Cobertura em tempo real", test: (p, t) => p.subgroup === "cobertura" || /tempo real|real time/.test(t) },
  { key: "mesmo-dia", label: "Entrega no mesmo dia", test: (_p, t) => /mesmo dia/.test(t) },
  { key: "palco", label: "Vídeos de palco", test: (_p, t) => /palco/.test(t) },
  { key: "aftermovie", label: "Aftermovie", test: (_p, t) => /p[óo]s-evento|aftermovie/.test(t) },
  { key: "festival", label: "Divulgação de festival", test: p => p.subgroup === "divulgacao" },
  { key: "marca", label: "Conteúdo de marca", test: (p, t) => p.subgroup === "marcas" || /conte[úu]do de marca/.test(t) },
  { key: "institucional", label: "Institucional", test: (_p, t) => /institucional/.test(t) },
  { key: "documentario", label: "Documentário", test: p => p.subgroup === "doc" },
  { key: "educativo", label: "Educação", test: (_p, t) => /educa/.test(t) },
  { key: "setor-publico", label: "Setor público", test: p => p.subgroup === "publico" },
  { key: "campanha", label: "Campanha eleitoral", test: (_p, t) => /campanha eleitoral/.test(t) },
  { key: "mandato", label: "Mandato", test: (_p, t) => /mandato/.test(t) },
  { key: "estrategia", label: "Estratégia", test: (_p, t) => /estrat[ée]gia/.test(t) },
];

export function tagsOf(p: Project): string[] {
  const txt = `${p.role ?? ""} ${p.client ?? ""} ${p.description ?? ""}`.toLowerCase();
  return TAGS.filter(t => t.test(p, txt)).map(t => t.key);
}

export const CAT_EMOJI: Record<string, string> = { tv: "📺", eventos: "🎪", publicidade: "🎬", politica: "🗳️" };
