/**
 * Higienização dos nomes dos projetos (funções puras: usadas no painel e nos testes).
 * Só SUGERE: nada é gravado sem você aprovar na tela /admin/higienizacao.
 */

const MINUSCULAS = new Set(["de", "da", "do", "das", "dos", "e", "em", "na", "no", "nas", "nos", "para", "a", "o", "ao", "aos", "as", "os", "à", "com", "por", "que"]);

/** Siglas que ficam em maiúsculas. */
const SIGLAS = new Set([
  "VT", "VJ", "RJ", "SP", "BA", "FB", "UFBA", "PSOL", "ACM", "LGBT", "VLT", "IA", "DJ", "MSP", "SP2B", "IDW", "SINDAE", "CUMOA", "PT", "TV", "CVP", "LED",
]);

/** Abreviações do Notion → palavra inteira (comparação sem acento, em maiúsculas). */
const EXPANDE: [RegExp, string][] = [
  [/\bVIS(?:ITA)?\s*-?\s*T(?:T)?EC\b|\bVSTT?EC\b|\bVISITATEC(?:NICA)?\b/g, "VISITA TÉCNICA"],
  [/\bAUDPUB\b/g, "AUDIÊNCIA PÚBLICA"],
  [/\bCRNVL\b/g, "CARNAVAL"],
  [/\bSSAOEXTRDNR\b/g, "SESSÃO EXTRAORDINÁRIA"],
  [/\bYTB\b/g, "YOUTUBE"],
  [/&/g, " & "],
  [/\bAP\b(?= EXPERIENCE)/g, "AFROPUNK"],
  [/\bPORQUE IR\b/g, "POR QUE IR"],
  [/\bAFPK\b/g, "AFROPUNK"],
  [/\bEXPRJ\b/g, "EXPERIENCE RJ"],
  [/\bPENAESCOLA\b|\bPE NA ESCOLA\b/g, "PÉ NA ESCOLA"],
  [/\bVID(\d)\b/g, "VÍDEO $1"],
  [/\bVT(\d+)\b/g, "VT $1"],
  [/\bVIDEOCVP\b/g, "VÍDEO CVP"],
  [/\bOQ\b/g, "O QUE"],
  [/\bN\b(?= PODEM)/g, "NÃO"],
  [/\bVC\b/g, "VOCÊ"],
  [/\bFIM6X1\b/gi, "FIM DA ESCALA 6X1"],
  [/\bASMINAS\b/g, "AS MINAS"],
  [/\bNANDATSUNAMI\b/g, "NANDA TSUNAMI"],
  [/\bPSOL50\b/g, "PSOL 50"],
  [/\bPROJETO1\+1\b/g, "PROJETO 1+1"],
];

/** Palavras que perderam o acento no Notion. */
const ACENTOS: Record<string, string> = {
  VIDEO: "VÍDEO", VIDEOS: "VÍDEOS", MIDIA: "MÍDIA", SESSAO: "SESSÃO", EDUCACAO: "EDUCAÇÃO", SOLUCOES: "SOLUÇÕES",
  SAO: "SÃO", ANIVERSARIO: "ANIVERSÁRIO", MATRICULAS: "MATRÍCULAS", RELOGIOS: "RELÓGIOS", VAGAO: "VAGÃO",
  DENUNCIA: "DENÚNCIA", SUBSIDIO: "SUBSÍDIO", ARRAIA: "ARRAIÁ", PUBLICO: "PÚBLICO", REFORCO: "REFORÇO",
  EXPANSAO: "EXPANSÃO", FORUM: "FÓRUM", GIRIAS: "GÍRIAS", VIOLENCIA: "VIOLÊNCIA", ASSEMBLEIA: "ASSEMBLEIA",
  CONTEUDO: "CONTEÚDO", CONTEUDOS: "CONTEÚDOS", ANIMACAO: "ANIMAÇÃO", ANIMACOES: "ANIMAÇÕES", GRAVACAO: "GRAVAÇÃO",
  GRAVACOES: "GRAVAÇÕES", MUDANCA: "MUDANÇA", SEGURANCA: "SEGURANÇA", COMISSAO: "COMISSÃO", SAUDE: "SAÚDE",
  REUNIAO: "REUNIÃO", MANIFESTACAO: "MANIFESTAÇÃO", HOMENAGEM: "HOMENAGEM", COMUNITARIA: "COMUNITÁRIA",
  ESPECIAL: "ESPECIAL", TECNICA: "TÉCNICA", PUBLICA: "PÚBLICA", METRO: "METRÔ", JUAZEIRO: "JUAZEIRO",
  BROMELIAS: "BROMÉLIAS", INGLES: "INGLÊS", BAIA: "BAÍA", ATE: "ATÉ", AGUA: "ÁGUA", RETROSPECTIVA: "RETROSPECTIVA",
};

/** Códigos de cliente que aparecem no começo do nome do Notion → nome do cliente. */
const CODIGO_CLIENTE: Record<string, string> = {
  PHA: "Hamilton Assis", CPHA: "Hamilton Assis", HC: "Hilton Coelho", HILTON: "Hilton Coelho", "HILTON COELHO": "Hilton Coelho",
  IDW: "IDW", QVOM: "Quero Ver o Momo", PETROBAHIA: "Petrobahia", "CHEF TATY ALBANO": "Chef Taty Albano",
  "CONEXÃO BAHIA": "42 Polegadas", "MOSAICO BAIANO": "42 Polegadas", "REMBRANDT MATRICULAS 2027": "Rembrandt",
  "CAIXA CULTURAL": "Caixa Cultural", ASMINAS: "As Minas",
};

/** Grafias diferentes do mesmo cliente → um nome só (comparação sem acento e sem caixa). */
const CLIENTE_ALIAS: Record<string, string> = {
  hilton: "Hilton Coelho", hc: "Hilton Coelho", "hilton coelho": "Hilton Coelho",
  "chefe taty albano": "Chef Taty Albano", "chef taty albano": "Chef Taty Albano",
  "quero ver o momo": "Quero Ver o Momo", "42 polegadas": "42 Polegadas", insight: "Studio Insight",
  "hamilton assis": "Hamilton Assis", pha: "Hamilton Assis", idw: "IDW", "as minas": "As Minas",
};

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const chave = (s: string) => semAcento(s).trim().toLowerCase().replace(/\s+/g, " ");

/** Nome com cara de código do Notion: data no começo, ou tudo em maiúsculas com hífens. */
export function pareceCodigo(t: string): boolean {
  const s = t.trim();
  if (/^\d{1,2}[-_]\d{1,2}[-_]\d{2,4}/.test(s) || /^\d{1,2}_[A-Z]+_/.test(s)) return true;
  const letras = s.replace(/[^A-Za-zÀ-ÿ]/g, "");
  return letras.length > 3 && letras === letras.toUpperCase() && /-/.test(s);
}

function capitaliza(parte: string): string {
  return parte.split(/\s+/).filter(Boolean).map((w, i) => {
    if (/^\[|\]$/.test(w)) return w.toLowerCase().replace(/led/, "LED");
    const nu = semAcento(w).toUpperCase().replace(/[^A-Z0-9+]/g, "");
    if (SIGLAS.has(nu)) return w.toUpperCase();
    if (nu === "YOUTUBE") return "YouTube";
    if (/^\d/.test(w)) return w.toLowerCase();
    const lw = w.toLowerCase();
    if (i > 0 && MINUSCULAS.has(lw)) return lw;
    return lw.charAt(0).toUpperCase() + lw.slice(1);
  }).join(" ");
}

/**
 * Título limpo a partir do nome do Notion.
 * "06-03-26-PHA-VSTTEC-ESCOLA MUNICIPAL METODISTA SUZANA" → "Visita Técnica — Escola Municipal Metodista Suzana"
 */
export function limparTitulo(nome: string): string {
  let s = nome.trim()
    .replace(/^\d{1,2}[-_]\d{1,2}[-_]\d{2,4}[-_\s]+/, "")
    .replace(/^(\d{1,2})_([A-ZÇ]+)_/, "")
    .replace(/_/g, " ")
    .replace(/\(IA\)/g, " (IA)")
    .replace(/\s*\|\s*/g, " - ");
  s = s.toUpperCase();
  for (const [re, por] of EXPANDE) s = s.replace(re, por);
  s = s.replace(/[A-ZÀ-Ý]+/g, w => ACENTOS[w] ?? w);
  const cruas = s.split(/\s*-\s*(?![^[]*\])/).map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
  // "MARATONA-DA-BAHIA": hífen no lugar de espaço em volta de conectivo
  const partes: string[] = [];
  for (let i = 0; i < cruas.length; i++) {
    if (MINUSCULAS.has(cruas[i].toLowerCase()) && partes.length && i + 1 < cruas.length) {
      partes[partes.length - 1] += ` ${cruas[i]} ${cruas[++i]}`;
    } else partes.push(cruas[i]);
  }
  // tira os códigos de cliente/formato do começo (PHA, IDW, HC, VJ, VT…) quando sobra conteúdo depois
  while (partes.length > 1 && (/^[A-Z0-9]{1,4}$/.test(partes[0]) || CODIGO_CLIENTE[partes[0]] || partes[0] === "HILTON COELHO")) {
    if (partes[0] === "VT" || partes[0] === "VJ") { partes.shift(); continue; }
    partes.shift();
  }
  // "Motivo 1", "Vídeo 2" no fim viram complemento entre parênteses
  return partes.map(capitaliza).join(" — ").replace(/\s+—\s+(Motivo \d|Vídeo \d)$/i, " ($1)").replace(/\(motivo/i, "(Motivo").replace(/\(vídeo/i, "(Vídeo");
}

/** Cliente normalizado. Usa o cliente atual; se vazio, tenta descobrir pelo código no nome. */
export function limparCliente(cliente: string | null | undefined, nomeOriginal?: string | null): string | null {
  const c = (cliente ?? "").trim();
  if (c) {
    const a = CLIENTE_ALIAS[chave(c)];
    if (a) return a;
    const letras = c.replace(/[^A-Za-zÀ-ÿ]/g, "");
    // só nomes com mais de uma palavra (ALFÃO, IDW ficam como estão: podem ser a grafia do artista)
    return /\s/.test(c) && letras.length > 4 && letras === letras.toUpperCase() ? capitaliza(c) : c;
  }
  if (!nomeOriginal) return null;
  const s = nomeOriginal.trim().replace(/^\d{1,2}[-_]\d{1,2}[-_]\d{2,4}[-_\s]+/, "").toUpperCase();
  const partes = s.split(/\s*-\s*/).map(x => x.trim()).filter(Boolean);
  for (const p of partes.slice(0, 3)) {
    if (CODIGO_CLIENTE[p]) return CODIGO_CLIENTE[p];
    const sem = p.replace(/^VT\s+/, "");
    if (CODIGO_CLIENTE[sem]) return CODIGO_CLIENTE[sem];
  }
  return null;
}

export type Sugestao = { title: string; client: string | null; mudaTitulo: boolean; mudaCliente: boolean };

/** O que mudar num projeto. Título só é trocado quando ainda está com cara de código do Notion. */
export function sugerir(p: { title: string | null; client: string | null; original?: string | null; notion?: boolean }): Sugestao {
  const atual = (p.title ?? "").trim();
  const base = (p.original ?? "").trim() || atual;
  const tudoMaiusculo = (t: string) => { const l = t.replace(/[^A-Za-zÀ-ÿ]/g, ""); return l.length > 3 && l === l.toUpperCase(); };
  const codigo = pareceCodigo(atual) || (Boolean(p.notion) && tudoMaiusculo(atual));
  const title = atual && !codigo ? atual : limparTitulo(base);
  const client = limparCliente(p.client, base);
  return { title, client, mudaTitulo: title !== atual, mudaCliente: (client ?? "") !== (p.client ?? "").trim() };
}

/** Data do começo do nome do Notion (MM-DD-AA; se o mês passar de 12, é DD-MM-AA) → "13/06/26". */
export function dataDoNome(nome: string | null | undefined): string | null {
  const m = (nome ?? "").trim().match(/^(\d{1,2})[-_](\d{1,2})[-_](\d{2,4})/);
  if (!m) return null;
  let [mes, dia] = [Number(m[1]), Number(m[2])];
  if (mes > 12) [mes, dia] = [dia, mes];
  const p2 = (n: number) => String(n).padStart(2, "0");
  return `${p2(dia)}/${p2(mes)}/${m[3].slice(-2)}`;
}

/** Sugestões de uma lista inteira: títulos repetidos do mesmo cliente ganham a data do Notion no fim. */
export function sugerirTodos<T extends { id: string; title: string | null; client: string | null; original?: string | null; notion?: boolean }>(lista: T[]) {
  const sug = lista.map(p => ({ p, s: sugerir(p) }));
  const conta = new Map<string, number>();
  const k = (x: { s: Sugestao }) => `${chave(x.s.client ?? "")}|${chave(x.s.title)}`;
  for (const x of sug) conta.set(k(x), (conta.get(k(x)) ?? 0) + 1);
  for (const x of sug) {
    if ((conta.get(k(x)) ?? 0) < 2 || !x.s.mudaTitulo) continue;
    const d = dataDoNome(x.p.original || x.p.title);
    if (d) { x.s.title = `${x.s.title} — ${d}`; }
  }
  return sug;
}
