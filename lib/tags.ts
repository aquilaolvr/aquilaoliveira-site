import type { Project } from "./types";

/**
 * Categorias do site, editáveis no painel (/admin/categorias, tabela "categorias").
 *  - tipo "categoria": o tipo de trabalho (Videoclipes, Aftermovies…)
 *  - tipo "setor": a área (Música, Cultura, Esporte…)
 * A ordem é o ranking de exibição. Cada projeto entra numa categoria quando a função, o cliente, o título
 * ou a descrição tem alguma das palavras-chave (começo de palavra, sem acento). "grupo-clipe" e "frente-politica"
 * casam com o Grupo e a Categoria do painel. Se o projeto tiver categorias marcadas à mão (planilha), elas valem
 * no lugar das automáticas daquele tipo.
 */
export type TipoCat = "categoria" | "setor";
export type Cat = { slug: string; nome: string; tipo: TipoCat; ordem: number; palavras: string[]; visivel: boolean };

const c = (tipo: TipoCat) => (slug: string, nome: string, palavras: string[]): Omit<Cat, "ordem"> => ({ slug, nome, tipo, palavras, visivel: true });
const cat = c("categoria"), set = c("setor");

/** Padrão (o mesmo da migration 0025): vale enquanto a tabela não existir ou estiver vazia. */
export const CATS_PADRAO: Cat[] = [
  cat("videoclipe", "Videoclipes", ["videoclipe", "grupo-clipe"]),
  cat("aftermovie", "Aftermovies", ["aftermovie", "pos-evento", "videos de cada dia", "video de cada dia"]),
  cat("cobertura", "Cobertura de eventos", ["cobertura", "tempo real", "real time", "mesmo dia", "videos de palco", "grupo-cobertura"]),
  cat("publicidade-institucional", "Publicidade e institucional", ["institucional", "conteudo de marca", "comercial", "grupo-marcas"]),
  cat("tv", "Televisão", ["tv aberta", "materias para tv", "vts de", "vts para", "grupo-televisao"]),
  cat("projecao", "Projeção mapeada", ["projecao", "mapead", "vj", "telas de", "cenografia"]),
  cat("documentario", "Documentários", ["documentar", "grupo-doc"]),
  cat("comunicacao-politica", "Comunicação política", ["frente-politica", "grupo-politica"]),
  cat("setor-publico", "Setor público", ["grupo-publico"]),
  cat("motion", "Motion design", ["animacao", "motion", "identidade em movimento"]),
  set("musica", "Música", ["grupo-clipe", "show", "festival", "carnaval", "afropunk", "samba", "banda", "ludmilla", "iza", "criolo", "sony music", "beyonc"]),
  set("cultura", "Cultura", ["cultur", "literari", "literatura", "cortejo", "independencia", "identidade", "carnaval", "afropunk", "negra", "olodum"]),
  set("arte", "Arte", ["arte", "artes", "artistic", "cenografia", "projecao", "mapead", "exposic", "visual"]),
  set("esporte", "Esporte", ["esporte", "triathlon", "resenha ge", "futebol", "atleta"]),
  set("setor-publicidade", "Publicidade", ["grupo-marcas", "budweiser", "seda", "devassa", "chatgpt", "comercial", "conteudo de marca"]),
  set("governo", "Governo e política", ["frente-politica", "grupo-publico", "governo", "secretaria", "camara", "assembleia", "mandato"]),
  set("educacao", "Educação", ["escola", "educa", "uniftc", "sesi", "salesiano", "unex", "professora", "universit"]),
].map((x, i) => ({ ...x, ordem: (i + 1) * 10 }));

/** Quantas categorias ficam à vista no filtro; o resto abre em "+ Mais categorias". */
export const CATEGORIAS_VISIVEIS = 6;

export const normaliza = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function textoDe(p: Project) {
  return normaliza(`${p.role ?? ""} ${p.client ?? ""} ${p.title ?? ""} ${p.description ?? ""} grupo-${p.subgroup ?? ""} frente-${p.category ?? ""}`);
}
const casa = (txt: string, palavra: string) => {
  const w = normaliza(palavra);
  return Boolean(w) && new RegExp(`(^|[^a-z0-9-])${esc(w)}`).test(txt);
};

/** Categorias de um projeto, separadas por tipo (marcadas à mão valem no lugar das automáticas daquele tipo). */
export function categoriasDe(p: Project, cats: Cat[]): Record<TipoCat, string[]> {
  const txt = textoDe(p);
  const manual = new Set(p.categorias ?? []);
  const de = (tipo: TipoCat) => {
    const doTipo = cats.filter(x => x.tipo === tipo);
    const mao = doTipo.filter(x => manual.has(x.slug));
    return (mao.length ? mao : doTipo.filter(x => x.palavras.some(w => casa(txt, w)))).map(x => x.slug);
  };
  return { categoria: de("categoria"), setor: de("setor") };
}

export const nomeDe = (cats: Cat[], slug: string) => cats.find(c => c.slug === slug)?.nome ?? slug;
