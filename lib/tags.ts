import type { Project } from "./types";

/**
 * Categorias do site: uma lista única, de seleção múltipla (como filtro de loja).
 * A ordem é o ranking: o que o Áquila mais faz e o que mais procuram, do mais forte para o mais raro.
 * Cada projeto ganha todas as categorias cujas regras batem com o subgrupo, a função ou a descrição.
 */
export const CATEGORIAS: { key: string; label: string; test: (p: Project, txt: string) => boolean }[] = [
  { key: "videoclipe", label: "Videoclipes",
    test: (p, t) => p.subgroup === "clipe" || /videoclipe/.test(t) },
  { key: "aftermovie", label: "Aftermovies",
    test: (_p, t) => /aftermovie|p[óo]s-evento|v[íi]deos? de (cada )?dia/.test(t) },
  { key: "cobertura", label: "Cobertura de eventos",
    test: (p, t) => p.subgroup === "cobertura" || /cobertura|tempo real|real time|mesmo dia|v[íi]deos de palco/.test(t) },
  { key: "publicidade", label: "Publicidade e institucional",
    test: (p, t) => p.subgroup === "marcas" || /institucional|conte[úu]do de marca|comercial|campanhas?\b/.test(t) },
  { key: "tv", label: "Televisão",
    test: (p, t) => p.subgroup === "televisao" || /tv aberta|mat[ée]rias para tv|vts? (de|para)/.test(t) },
  { key: "projecao", label: "Projeção mapeada",
    test: (_p, t) => /proje[çc][ãa]o|mapead|\bvj\b|telas de|cenografia/.test(t) },
  { key: "documentario", label: "Documentários",
    test: (p, t) => p.subgroup === "doc" || /document[áa]rio/.test(t) },
  { key: "politica", label: "Comunicação política",
    test: (p) => p.category === "politica" || p.subgroup === "politica" },
  { key: "publico", label: "Setor público",
    test: (p) => p.subgroup === "publico" },
  { key: "motion", label: "Motion design",
    test: (_p, t) => /anima[çc][ãa]o|motion|identidade em movimento/.test(t) },
];

/** Quantas categorias ficam à vista; o resto abre em "+ Mais categorias". */
export const CATEGORIAS_VISIVEIS = 6;

export function categoriasDe(p: Project): string[] {
  const txt = `${p.role ?? ""} ${p.client ?? ""} ${p.title ?? ""} ${p.description ?? ""}`.toLowerCase();
  return CATEGORIAS.filter(c => c.test(p, txt)).map(c => c.key);
}

export const labelCategoria = (key: string) => CATEGORIAS.find(c => c.key === key)?.label ?? key;

/**
 * Setor / área do trabalho: segundo filtro, independente do tipo de entrega.
 * Dentro de um grupo vale "qualquer um"; entre os dois grupos, "e" (como filtro de loja).
 */
export const SETORES: { key: string; label: string; test: (p: Project, txt: string) => boolean }[] = [
  { key: "musica", label: "Música",
    test: (p, t) => p.subgroup === "clipe" || /show|festival|carnaval|afropunk|samba|banda|ludmilla|iza\b|criolo|sony music|beyonc/.test(t) },
  { key: "cultura", label: "Cultura",
    test: (_p, t) => /cultur|liter[áa]ri|literatura|cortejo|independ[êe]ncia|identidade|carnaval|afropunk|negra|olodum|cultural/.test(t) },
  { key: "arte", label: "Arte",
    test: (_p, t) => /\barte\b|\bartes\b|art[íi]stic|cenografia|proje[çc][ãa]o|mapead|exposi[çc]|visual/.test(t) },
  { key: "esporte", label: "Esporte",
    test: (_p, t) => /esporte|triathlon|resenha ge|futebol|atleta/.test(t) },
  { key: "publicidade", label: "Publicidade",
    test: (p, t) => p.subgroup === "marcas" || /budweiser|seda\b|devassa|chatgpt|campanha de marca|comercial|conte[úu]do de marca/.test(t) },
  { key: "governo", label: "Governo e política",
    test: (p, t) => p.category === "politica" || p.subgroup === "publico" || /governo|secretaria|c[âa]mara|assembleia|mandato/.test(t) },
  { key: "educacao", label: "Educação",
    test: (_p, t) => /escola|educa|uniftc|sesi|salesiano|unex|professora|universit/.test(t) },
];

const textoDe = (p: Project) => `${p.role ?? ""} ${p.client ?? ""} ${p.title ?? ""} ${p.description ?? ""}`.toLowerCase();
export const setoresDe = (p: Project): string[] => SETORES.filter(s => s.test(p, textoDe(p))).map(s => s.key);
