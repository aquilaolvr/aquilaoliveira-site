/** Regras do quadro de status: o que cada projeto precisa para ir ao ar. */
export type Cor = "ok" | "aberto" | "falta";
export type Campo = { key: string; label: string; obrigatorio: boolean; cor: Cor; dica?: string };

type P = {
  title?: string | null; client?: string | null; category?: string | null; year?: string | null; role?: string | null;
  description?: string | null; ficha_tecnica?: string | null; cover_url?: string | null; video_url?: string | null;
  clip_mp4_url?: string | null; stills?: string[] | null; thumb_reprovada?: boolean | null;
};
const tem = (v?: string | null) => Boolean(v && v.trim());

/** verde = feito · cinza = em aberto (opcional, ou thumb reprovada) · vermelho = obrigatório que falta */
export function camposDe(p: P): Campo[] {
  const c = (key: string, label: string, obrigatorio: boolean, feito: boolean, dica?: string): Campo =>
    ({ key, label, obrigatorio, dica, cor: feito ? "ok" : obrigatorio ? "falta" : "aberto" });
  const thumb: Campo = !p.cover_url
    ? { key: "thumb", label: "Thumb", obrigatorio: true, cor: "falta", dica: "Ainda sem thumb gerada" }
    : p.thumb_reprovada
      ? { key: "thumb", label: "Thumb", obrigatorio: true, cor: "aberto", dica: "Thumb reprovada: trocar ou gerar de novo" }
      : { key: "thumb", label: "Thumb", obrigatorio: true, cor: "ok" };
  return [
    c("titulo", "Título", true, tem(p.title)),
    thumb,
    c("descricao", "Descrição", true, tem(p.description)),
    c("conteudo", "Conteúdo", true, tem(p.video_url) || tem(p.clip_mp4_url), "Link do vídeo ou arquivo"),
    c("cliente", "Cliente", true, tem(p.client)),
    c("categoria", "Categoria", true, tem(p.category)),
    c("ano", "Ano", false, tem(p.year)),
    c("funcao", "Função", false, tem(p.role)),
    c("ficha", "Ficha técnica", false, tem(p.ficha_tecnica)),
    c("fotos", "Fotos", false, (p.stills?.length ?? 0) > 0),
  ];
}

export function resumo(campos: Campo[]) {
  const obr = campos.filter(x => x.obrigatorio);
  return { feitos: obr.filter(x => x.cor === "ok").length, total: obr.length, faltam: campos.filter(x => x.cor === "falta").length,
    pronto: obr.every(x => x.cor === "ok") };
}
