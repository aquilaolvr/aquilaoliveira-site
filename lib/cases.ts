/**
 * "Portfólio do case": conteúdo extra das páginas de projetos grandes (por slug).
 * Aparece no fim da página do projeto, depois do texto e das fotos.
 * Vídeos: link do YouTube/Vimeo. Edição sem vídeos ainda mostra o espaço "em breve".
 */
export type CaseVideo = { titulo: string; url: string };
export type CaseEntrega = { titulo: string; texto: string };
export type CaseEdicao = { ano: string; texto?: string; videos: CaseVideo[] };
export type Case = {
  resumo: string;
  agencia?: string;
  produtora?: string;
  funcao?: string;
  periodo?: string;
  numeros: { valor: string; rotulo: string }[];
  entregas: CaseEntrega[];
  exemplos?: { titulo: string; videos: CaseVideo[] };
  edicoes: CaseEdicao[];
};

export const CASES: Record<string, Case> = {
  "festival-de-verao": {
    agencia: "Gamboa",
    produtora: "42 Polegadas",
    funcao: "Motion Designer",
    periodo: "2022 a 2024",
    resumo:
      "Três edições do Festival de Verão Salvador. Pela produtora 42 Polegadas, " +
      "fui responsável pelo movimento da marca: animei o conceito base da identidade visual de cada ano e levei essa " +
      "linguagem para tudo o que foi para a TV e para as redes — das cartelas aos VTs, incluindo a trilha sonora.",
    numeros: [
      { valor: "3", rotulo: "edições seguidas (2022, 2023 e 2024)" },
      { valor: "+30", rotulo: "VTs para TV configurados por edição" },
      { valor: "100%", rotulo: "do motion das peças do festival" },
    ],
    entregas: [
      { titulo: "Identidade visual em movimento",
        texto: "Animação do conceito base da identidade visual de cada edição: a partir da arte do ano, criei o jeito de a marca se mexer, que virou a base de todas as outras peças." },
      { titulo: "Cartelas e vídeos para redes sociais",
        texto: "Animação das cartelas de line-up, datas e chamadas, e dos vídeos para as redes sociais, no ritmo das divulgações de cada dia." },
      { titulo: "Trilha sonora dos VTs",
        texto: "Criação da trilha sonora dos VTs, com remixes das músicas das atrações, para cada filme ter a energia do palco." },
      { titulo: "Mais de 30 VTs televisivos por edição",
        texto: "Montagem e configuração de toda a família de VTs para a TV — versões, durações, assinaturas e entregas no padrão das emissoras." },
      { titulo: "Motion de todas as peças",
        texto: "Todo o motion das peças do festival, mantendo a mesma linguagem do primeiro teaser à última chamada." },
    ],
    exemplos: {
      titulo: "Alguns exemplos",
      videos: [{ titulo: "Festival de Verão — exemplo", url: "https://youtu.be/wMTaD1atoTQ" }],
    },
    edicoes: [
      { ano: "2024", videos: [] },
      { ano: "2023", videos: [] },
      { ano: "2022", videos: [] },
    ],
  },
};

export const caseDe = (slug: string | null | undefined): Case | null => (slug ? CASES[slug] ?? null : null);
