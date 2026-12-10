/**
 * Regras do quadro de status: o que cada projeto precisa para ir ao ar.
 * Cada coluna tem um valor automático (pelos dados do projeto) que pode ser trocado à mão na planilha
 * (projects.quadro_status). Cores: verde feito · âmbar parcial · vermelho falta · cinza em aberto / N/A.
 */
export type Valor = "ok" | "parcial" | "falta" | "na" | "aberto";
export type Cor = "ok" | "aberto" | "falta";
export type Campo = { key: string; label: string; obrigatorio: boolean; cor: Cor; valor: Valor; auto: boolean; dica?: string };

export const VALORES: { v: Valor; label: string }[] = [
  { v: "ok", label: "OK" }, { v: "parcial", label: "Parcial" }, { v: "falta", label: "Falta" },
  { v: "na", label: "N/A" }, { v: "aberto", label: "Em aberto" },
];
export const rotuloValor = (v: Valor) => VALORES.find(x => x.v === v)?.label ?? v;
const ehValor = (v: unknown): v is Valor => VALORES.some(x => x.v === v);

type P = {
  title?: string | null; client?: string | null; category?: string | null; year?: string | null; role?: string | null;
  description?: string | null; ficha_tecnica?: string | null; cover_url?: string | null; video_url?: string | null;
  clip_mp4_url?: string | null; stills?: string[] | null; thumb_reprovada?: boolean | null;
  instagram_media_id?: string | null; results?: Record<string, unknown> | null; quadro_status?: Record<string, unknown> | null;
};

/** Colunas fixas do quadro e se contam como obrigatórias por padrão (dá para mudar em "Configurar"). */
export const CAMPOS_QUADRO: { key: string; label: string; padrao: boolean }[] = [
  { key: "post", label: "Post", padrao: false },
  { key: "titulo", label: "Título", padrao: true }, { key: "thumb", label: "Thumb", padrao: true },
  { key: "descricao", label: "Descrição", padrao: true }, { key: "conteudo", label: "Conteúdo", padrao: true },
  { key: "cliente", label: "Cliente", padrao: true }, { key: "categoria", label: "Categoria", padrao: true },
  { key: "ano", label: "Ano", padrao: false }, { key: "funcao", label: "Função", padrao: false },
  { key: "ficha", label: "Ficha técnica", padrao: false }, { key: "fotos", label: "Fotos", padrao: false },
];
export const OBRIGATORIOS_PADRAO = CAMPOS_QUADRO.filter(c => c.padrao).map(c => c.key);

/** Coluna extra criada no painel: chave estável a partir do nome. */
export const chaveExtra = (nome: string) =>
  "x-" + nome.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 40);

const tem = (v?: string | null) => Boolean(v && v.trim());
const corDe = (v: Valor): Cor => (v === "ok" || v === "na" ? "ok" : v === "falta" ? "falta" : "aberto");

export function camposDe(p: P, obrigatorios: string[] = OBRIGATORIOS_PADRAO, extras: string[] = []): Campo[] {
  const ob = (k: string) => obrigatorios.includes(k);
  const manual = (p.quadro_status ?? {}) as Record<string, unknown>;
  const mk = (key: string, label: string, auto: Valor, dica?: string): Campo => {
    const m = manual[key];
    const valor = ehValor(m) ? m : auto;
    return { key, label, obrigatorio: ob(key), valor, cor: corDe(valor), auto: !ehValor(m), dica };
  };
  const feito = (key: string, sim: boolean): Valor => (sim ? "ok" : ob(key) ? "falta" : "aberto");
  const fonte = String(p.results?.fonte ?? "");
  return [
    mk("post", "Post", feito("post", tem(p.instagram_media_id) || /insta/i.test(fonte)), "Publicado no Instagram"),
    mk("titulo", "Título", feito("titulo", tem(p.title))),
    mk("thumb", "Thumb", !p.cover_url ? feito("thumb", false) : p.thumb_reprovada ? "aberto" : "ok",
      !p.cover_url ? "Ainda sem thumb gerada" : p.thumb_reprovada ? "Thumb reprovada" : undefined),
    mk("descricao", "Descrição", feito("descricao", tem(p.description))),
    mk("conteudo", "Conteúdo", feito("conteudo", tem(p.video_url) || tem(p.clip_mp4_url)), "Link do vídeo ou arquivo"),
    mk("cliente", "Cliente", feito("cliente", tem(p.client))),
    mk("categoria", "Categoria", feito("categoria", tem(p.category))),
    mk("ano", "Ano", feito("ano", tem(p.year))),
    mk("funcao", "Função", feito("funcao", tem(p.role))),
    mk("ficha", "Ficha técnica", feito("ficha", tem(p.ficha_tecnica))),
    mk("fotos", "Fotos", feito("fotos", (p.stills?.length ?? 0) > 0)),
    ...extras.map(nome => mk(chaveExtra(nome), nome, ob(chaveExtra(nome)) ? "falta" : "aberto")),
  ];
}

export function resumo(campos: Campo[]) {
  const obr = campos.filter(x => x.obrigatorio);
  return { feitos: obr.filter(x => x.cor === "ok").length, total: obr.length, faltam: campos.filter(x => x.cor === "falta").length,
    pronto: obr.every(x => x.cor === "ok") };
}
