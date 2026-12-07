// =====================================================================
//  SINCRONIZAR PROJETOS — preenche o site sozinho a partir do seu banco
//
//  Fonte dos dados (usa a primeira que existir):
//    1. Notion   → variáveis NOTION_TOKEN + NOTION_DATABASE_ID
//    2. Arquivo  → dados/projetos.db | .sqlite  (banco SQLite)
//                  dados/projetos.sql           (exportação com INSERTs: MySQL, SQLite…)
//
//  O que faz:
//    • lê cada linha/página e transforma em projeto do site
//      (gera endereço, número do portfólio e categoria sozinho se faltar)
//    • identifica os vídeos: link do YouTube na linha OU, com YOUTUBE_CHANNEL_ID,
//      procura no seu canal um vídeo com o mesmo título
//    • baixa a capa (campo "capa" ou a thumb do YouTube) se o projeto não tiver
//    • grava src/data/projetos-auto.json (o site junta com projetos.ts — o que
//      está escrito à mão em projetos.ts sempre ganha)
//    • gera FILA-OPERADOR.md: o que falta subir (vídeo, capa, loop) e o que
//      foi identificado automaticamente e precisa de conferência
//    • no Notion, marca a coluna "Status" com "Operador: subir" ou "No site"
//
//  Custo: zero. Só usa o Node (sem pacotes), a API grátis do Notion e
//  1 unidade de cota do YouTube a cada 50 vídeos do canal.
//
//  Rodar à mão:  npm run projetos
// =====================================================================
/* eslint-disable @typescript-eslint/no-explicit-any -- respostas da API do Notion */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { MANUAL, ytId, type Cat, type Sub, type Metric } from "../src/data/projetos.ts";

const OUT = "src/data/projetos-auto.json";
const FILA = "FILA-OPERADOR.md";
const IMG_DIR = "public/images/auto";
const env = process.env;

/* ---------------- utilidades ---------------- */
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
const chave = (s: string) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, "");
const slug = (s: string) => semAcento(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const palavras = (s: string) => semAcento(s).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !PARADAS.has(w));
const PARADAS = new Set(["the", "and", "com", "para", "dos", "das", "por", "uma", "official", "oficial", "video", "clipe", "clip"]);
const sim = (v: unknown) => v === true || v === 1 || /^(1|s|sim|true|yes|x|✓)$/i.test(String(v ?? "").trim());

type Linha = Record<string, unknown>;
type Auto = {
  n?: string; id: string; t?: string; client?: string; cat?: Cat; sub?: Sub;
  role?: { pt: string; en: string }; y?: string; img?: string; youtube?: string; vimeo?: string;
  clip?: string; feat?: boolean; resultados?: Partial<Record<Metric, number>> & { fonte?: string };
};

/** Pega o valor de uma coluna aceitando vários nomes (sem ligar pra acento/maiúscula). */
function campo(l: Linha, ...nomes: string[]): string {
  const idx = new Map(Object.keys(l).map((k) => [chave(k), k]));
  for (const n of nomes) {
    const k = idx.get(chave(n));
    if (k != null && l[k] != null && String(l[k]).trim() !== "") return String(l[k]).trim();
  }
  return "";
}

/* ---------------- 1. ler a fonte ---------------- */
type Registro = { linha: Linha; notionId?: string; notionProps?: Record<string, { type: string }> };

async function lerNotion(): Promise<Registro[]> {
  const H = { Authorization: `Bearer ${env.NOTION_TOKEN}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" };
  const out: Registro[] = [];
  let cursor: string | undefined;
  do {
    const res = await fetch(`https://api.notion.com/v1/databases/${env.NOTION_DATABASE_ID}/query`, {
      method: "POST", headers: H, body: JSON.stringify({ page_size: 100, start_cursor: cursor }),
    });
    if (!res.ok) throw new Error(`Notion ${res.status}: ${await res.text()}`);
    const j = await res.json();
    for (const pg of j.results) {
      const linha: Linha = {};
      for (const [nome, p] of Object.entries<any>(pg.properties))
        linha[nome] = p.type === "relation" ? await titulosRelacionados(p.relation, H) : valorNotion(p);
      out.push({ linha, notionId: pg.id, notionProps: pg.properties });
    }
    cursor = j.has_more ? j.next_cursor : undefined;
  } while (cursor);
  return out;
}

/** Relações (ex.: Cliente) vêm só com IDs → busca o título de cada página uma vez. */
const cacheTitulos = new Map<string, string>();
async function titulosRelacionados(rel: { id: string }[], H: Record<string, string>) {
  const nomes: string[] = [];
  for (const { id } of rel ?? []) {
    if (!cacheTitulos.has(id)) {
      const res = await fetch(`https://api.notion.com/v1/pages/${id}`, { headers: H });
      const pg = res.ok ? await res.json() : null;
      const tit = pg && Object.values<any>(pg.properties).find((x) => x.type === "title");
      cacheTitulos.set(id, tit ? valorNotion(tit) as string : "");
    }
    if (cacheTitulos.get(id)) nomes.push(cacheTitulos.get(id)!);
  }
  return nomes.join(", ");
}

function valorNotion(p: any): unknown {
  const txt = (a: any[]) => (a ?? []).map((x) => x.plain_text).join("");
  switch (p.type) {
    case "title": return txt(p.title);
    case "rich_text": return txt(p.rich_text);
    case "select": return p.select?.name ?? "";
    case "status": return p.status?.name ?? "";
    case "multi_select": return p.multi_select.map((x: any) => x.name).join(", ");
    case "url": case "email": case "phone_number": return p[p.type] ?? "";
    case "number": return p.number;
    case "checkbox": return p.checkbox;
    case "date": return p.date?.start?.slice(0, 4) ?? "";
    case "files": { const f = p.files?.[0]; return f ? (f.file?.url ?? f.external?.url) : ""; }
    case "formula": return p.formula?.[p.formula.type] ?? "";
    default: return "";
  }
}

async function lerArquivo(): Promise<Registro[]> {
  // node:sqlite vem no Node 22+ (sem instalar nada); o import por variável evita exigir os tipos dele
  const modulo = "node:sqlite";
  const { DatabaseSync } = (await import(modulo)) as {
    DatabaseSync: new (arquivo: string) => { exec(sql: string): void; prepare(sql: string): { all(): unknown[] } };
  };
  const db = ["dados/projetos.db", "dados/projetos.sqlite"].find(existsSync);
  const sql = existsSync("dados/projetos.sql") ? "dados/projetos.sql" : undefined;
  if (!db && !sql) return [];
  const con = new DatabaseSync(db ?? ":memory:");
  if (!db) con.exec(limparSql(readFileSync(sql!, "utf8")));
  const tabelas = (con.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[]).map((t) => t.name);
  const tabela = env.SQL_TABELA || tabelas.find((t) => /^(projetos?|projects?|videos?|trabalhos?|portfolio)$/i.test(t)) || tabelas[0];
  if (!tabela) throw new Error("Nenhuma tabela encontrada no arquivo SQL.");
  console.log(`Lendo tabela "${tabela}" de ${db ?? sql}`);
  return (con.prepare(`SELECT * FROM "${tabela}"`).all() as Linha[]).map((linha) => ({ linha }));
}

/** Deixa uma exportação do MySQL/phpMyAdmin/Postgres legível pelo SQLite. */
function limparSql(s: string) {
  return s
    .replace(/\/\*![\s\S]*?\*\/;?/g, "")
    .replace(/^\s*(SET|LOCK TABLES|UNLOCK TABLES|START TRANSACTION|COMMIT|USE|DROP DATABASE|CREATE DATABASE|SELECT pg_catalog|ALTER TABLE|CREATE (UNIQUE )?INDEX|CREATE SEQUENCE)\b[^;]*;/gim, "")
    .replace(/^\s*(PRIMARY |UNIQUE |FULLTEXT )?KEY\s+[`"\w]+\s*\([^)]*\),?\s*$/gim, "")
    .replace(/,(\s*\))/g, "$1")
    .replace(/\)\s*(ENGINE|DEFAULT CHARSET|AUTO_INCREMENT|CHARSET|COLLATE)[^;]*;/gi, ");")
    .replace(/\b(AUTO_INCREMENT|UNSIGNED|ZEROFILL)\b/gi, "")
    .replace(/\b(CHARACTER SET|COLLATE)\s+\w+/gi, "")
    .replace(/\bCOMMENT\s+'(?:[^']|'')*'/gi, "")
    .replace(/\bpublic\./g, "")
    .replace(/::[a-z ]+(\[\])?/gi, "")
    .replace(/\\\\/g, "\\")
    .replace(/\\'/g, "''");
}

/* ---------------- 2. transformar em projeto ---------------- */
const PREFIXO: Record<Cat, string> = { tv: "02", eventos: "03", publicidade: "04", politica: "05" };

function adivinharCat(texto: string): { cat: Cat; sub: Sub } {
  const t = semAcento(texto).toLowerCase();
  if (/clipe|videoclipe|music video/.test(t)) return { cat: "tv", sub: "clipe" };
  if (/televis|programa|\btv\b|rede bahia|globo/.test(t)) return { cat: "tv", sub: "televisao" };
  if (/tempo real|real time|cobertura|mesmo dia|aftermovie|evento|show|festa|bloco/.test(t)) return { cat: "eventos", sub: "cobertura" };
  if (/festival|divulga/.test(t)) return { cat: "eventos", sub: "divulgacao" };
  if (/campanha eleitoral|mandato|vereador|deputad|candidat|eleic|politic/.test(t)) return { cat: "politica", sub: "politica" };
  if (/document/.test(t)) return { cat: "publicidade", sub: "doc" };
  if (/governo|secretaria|prefeitura|public|conferencia/.test(t)) return { cat: "publicidade", sub: "publico" };
  return { cat: "publicidade", sub: "marcas" };
}
const CAT_NOMES: Record<string, Cat> = { tv: "tv", televisao: "tv", videoclipe: "tv", clipe: "tv", eventos: "eventos", evento: "eventos", aftermovie: "eventos", aftermovies: "eventos", publicidade: "publicidade", institucional: "publicidade", marcas: "publicidade", politica: "politica", comunicacaopolitica: "politica" };
const SUB_NOMES: Record<string, Sub> = { televisao: "televisao", tv: "televisao", clipe: "clipe", videoclipe: "clipe", divulgacao: "divulgacao", cobertura: "cobertura", temporeal: "cobertura", marcas: "marcas", marca: "marcas", empresa: "marcas", doc: "doc", documentario: "doc", publico: "publico", setorpublico: "publico", politica: "politica", campanha: "politica", mandato: "politica" };
const METRICAS: Metric[] = ["views", "alcance", "impressoes", "publico", "curtidas", "comentarios", "compartilhamentos", "salvamentos"];

type Item = { a: Auto; r?: Registro; arquivo: string; capaUrl: string; publicar: boolean; manual: boolean };

function paraProjeto(r: Registro): Item | null {
  const l = r.linha;
  const t = campo(l, "titulo no site", "titulo", "titulo de demanda", "title", "nome", "projeto", "name", "t");
  if (!t) return null;
  const pub = campo(l, "publicar no site", "publicar", "no site", "publico_site", "publish");
  const status = campo(l, "status", "situacao");
  // No Notion só vai pro site o que tiver "Publicar no site" marcado (o banco tem demandas internas).
  const publicar = usaNotion ? sim(pub) : pub ? sim(pub) : !/rascunho|privad|nao publicar|arquivad|cancelad/i.test(semAcento(status));

  const idInformado = campo(l, "slug", "id_site", "endereco", "id");
  // (o ID automático do Notion é número → é ignorado e o endereço sai do título)
  // id numérico do banco não serve como endereço → usa o título
  const id = idInformado && !/^\d+$/.test(idInformado) ? slug(idInformado) : slug(t);
  // mesmo projeto já escrito à mão? (endereço igual, título igual, ou mesmas palavras ignorando "clipe", "vídeo", "oficial"…)
  const sem = (x: string) => [...new Set(palavras(x))].sort().join(" ");
  const manual = MANUAL.find((m) => m.id === id || chave(m.t) === chave(t)) ?? MANUAL.find((m) => sem(m.t) !== "" && sem(m.t) === sem(t));

  const a: Auto = { id: manual?.id ?? id };
  const yt = campo(l, "youtube", "link youtube", "link", "url", "video", "video_url", "link_video");
  const ytMatch = (yt + " " + Object.values(l).join(" ")).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)[\w-]{11}/);
  if (ytMatch) a.youtube = ytId(ytMatch[0]);
  const vimeo = (campo(l, "vimeo") + " " + yt).match(/vimeo\.com\/(?:video\/)?(\d+)/) ?? campo(l, "vimeo").match(/^(\d+)$/);
  if (vimeo) a.vimeo = vimeo[1];

  if (!manual) {
    const client = campo(l, "cliente no site", "cliente", "cliente 1", "client", "marca", "artista", "empresa", "contratante");
    const rolePt = campo(l, "funcao no site", "funcao", "role", "tipo de servico", "servico", "o que fiz"); // "Descrição" fica de fora: é anotação interna
    const roleEn = campo(l, "funcao_en", "role_en", "descricao_en", "english");
    const catTxt = campo(l, "frente no site", "categoria", "frente", "cat", "category");
    const subTxt = campo(l, "subcategoria", "sub", "tipo", "formato", "type");
    const palpite = adivinharCat([catTxt, subTxt, t, client, rolePt].join(" "));
    const cat = CAT_NOMES[chave(catTxt)] ?? palpite.cat;
    const sub = SUB_NOMES[chave(subTxt)] ?? (palpite.cat === cat ? palpite.sub : adivinharCat(cat).sub);
    Object.assign(a, {
      n: campo(l, "numero", "n", "codigo") || undefined,
      t, client: client || t, cat, sub,
      role: { pt: rolePt || (SUBS_PT[sub] ?? ""), en: roleEn || rolePt || (SUBS_PT[sub] ?? "") },
      y: campo(l, "ano", "year", "periodo", "data", "date", "data de inicio", "data de termino"),
    });
    if (sim(campo(l, "destaque na home", "destaque", "feat", "home", "featured"))) a.feat = true;
    const clip = campo(l, "loop", "clip");
    if (clip) a.clip = clip.replace(/\.mp4$/i, "");
  }
  const resultados: Auto["resultados"] = {};
  for (const m of METRICAS) {
    const v = Number(campo(l, m, m === "views" ? "visualizacoes" : m).replace(/\./g, "").replace(",", "."));
    if (v > 0) resultados[m] = v;
  }
  if (Object.keys(resultados).length) a.resultados = { ...resultados, fonte: campo(l, "fonte", "fonte_resultados") || undefined };

  return {
    a, r, publicar, manual: !!manual,
    arquivo: campo(l, "arquivo", "arquivos", "caminho", "path", "arquivo_video", "pasta", "file"),
    capaUrl: campo(l, "capa", "cover", "thumb", "imagem", "image"),
  };
}
const SUBS_PT: Partial<Record<Sub, string>> = { clipe: "Videoclipe", cobertura: "Cobertura audiovisual", doc: "Documentário", marcas: "Conteúdo de marca", publico: "Produção audiovisual", politica: "Realizador de vídeo", televisao: "Conteúdo para TV", divulgacao: "Divulgação de festival" };

/* ---------------- 3. achar vídeos no canal do YouTube ---------------- */
type VideoCanal = { id: string; titulo: string };
async function videosDoCanal(): Promise<VideoCanal[]> {
  const KEY = env.YOUTUBE_API_KEY, canais = (env.YOUTUBE_CHANNEL_ID ?? "").split(/[,\s]+/).filter(Boolean);
  if (!KEY || !canais.length) return [];
  const out: VideoCanal[] = [];
  for (const c of canais) {
    const lista = c.startsWith("UC") ? "UU" + c.slice(2) : c; // UC… = canal → UU… = lista de envios
    let page = "";
    do {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${lista}&key=${KEY}${page && "&pageToken=" + page}`);
      if (!res.ok) { console.warn(`YouTube (${c}):`, res.status, await res.text()); break; }
      const j = await res.json();
      for (const it of j.items ?? []) out.push({ id: it.snippet.resourceId.videoId, titulo: it.snippet.title });
      page = j.nextPageToken ?? "";
    } while (page);
  }
  console.log(`${out.length} vídeos encontrados no(s) canal(is).`);
  return out;
}

/** Vídeo do canal cujo título contém todas as palavras do título do projeto. */
function acharNoCanal(titulo: string, videos: VideoCanal[], usados: Set<string>) {
  const p = palavras(titulo);
  if (!p.length) return undefined;
  const candidatos = videos.filter((v) => !usados.has(v.id) && p.every((w) => palavras(v.titulo).includes(w)));
  return candidatos.length === 1 ? candidatos[0] : undefined; // ambíguo = não chuta
}

/* ---------------- 4. capas ---------------- */
async function baixar(url: string, destino: string) {
  try {
    const res = await fetch(url);
    if (!res.ok || !(res.headers.get("content-type") ?? "").startsWith("image/")) return false;
    mkdirSync(IMG_DIR, { recursive: true });
    writeFileSync(destino, Buffer.from(await res.arrayBuffer()));
    return true;
  } catch { return false; }
}
const temImg = (nome: string) => existsSync(`public/images/${nome}.jpg`);

/* ---------------- principal ---------------- */
const usaNotion = !!(env.NOTION_TOKEN && env.NOTION_DATABASE_ID);
const registros = usaNotion ? await lerNotion() : await lerArquivo();
if (!registros.length) {
  console.log("Nenhuma fonte encontrada (Notion ou dados/projetos.sql|.db). Nada mudou.");
  process.exit(0);
}
const fonte = usaNotion ? "Notion" : "arquivo SQL";
const itens = registros.map(paraProjeto).filter((x): x is Item => !!x && x.publicar);

// junta linhas repetidas pelo mesmo id
const porId = new Map<string, Item>();
for (const it of itens) porId.set(it.a.id, porId.has(it.a.id) ? { ...porId.get(it.a.id)!, ...it, a: { ...porId.get(it.a.id)!.a, ...it.a } } : it);

// números do portfólio para projetos novos
const usados = new Set([...MANUAL.map((m) => m.n), ...[...porId.values()].map((i) => i.a.n).filter(Boolean)]);
for (const it of porId.values()) {
  if (it.manual || it.a.n) continue;
  const pre = PREFIXO[it.a.cat!];
  let k = 1;
  while (usados.has(`${pre}.${String(k).padStart(2, "0")}`)) k++;
  it.a.n = `${pre}.${String(k).padStart(2, "0")}`;
  usados.add(it.a.n);
}

// vídeos do canal → projetos sem vídeo (os do banco e os escritos à mão)
const canal = await videosDoCanal();
const identificados: { id: string; t: string; video: VideoCanal }[] = [];
const jaUsados = new Set<string>([...MANUAL.map((m) => m.youtube && ytId(m.youtube)), ...[...porId.values()].map((i) => i.a.youtube)].filter(Boolean) as string[]);
if (canal.length) {
  const alvos = [...MANUAL.map((m) => ({ id: m.id, t: m.t, tem: !!(m.youtube || m.vimeo) })), ...[...porId.values()].filter((i) => !i.manual).map((i) => ({ id: i.a.id, t: i.a.t!, tem: false }))];
  for (const alvo of alvos) {
    const it = porId.get(alvo.id);
    if (alvo.tem || it?.a.youtube || it?.a.vimeo) continue;
    const v = acharNoCanal(alvo.t, canal, jaUsados);
    if (!v) continue;
    jaUsados.add(v.id);
    identificados.push({ id: alvo.id, t: alvo.t, video: v });
    if (it) it.a.youtube = v.id;
    else porId.set(alvo.id, { a: { id: alvo.id, youtube: v.id }, arquivo: "", capaUrl: "", publicar: true, manual: true });
  }
}

// capas dos projetos novos
for (const it of porId.values()) {
  if (it.manual) continue;
  const padrao = "projetos/" + it.a.n!.replace(".", "-");
  if (temImg(padrao)) continue;
  const nome = `auto/${it.a.id}`;
  if (!temImg(nome)) {
    const ok = (it.capaUrl && /^https?:/.test(it.capaUrl) && (await baixar(it.capaUrl, `public/images/${nome}.jpg`)))
      || (it.a.youtube && ((await baixar(`https://i.ytimg.com/vi/${it.a.youtube}/maxresdefault.jpg`, `public/images/${nome}.jpg`))
        || (await baixar(`https://i.ytimg.com/vi/${it.a.youtube}/hqdefault.jpg`, `public/images/${nome}.jpg`))));
    if (!ok) { it.a.img = "head"; continue; } // foto provisória até o operador pôr a capa (fica na fila)
  }
  it.a.img = nome;
}

// loop da thumb: se o operador já pôs public/video/<id>.mp4, liga sozinho
for (const m of MANUAL) {
  if (m.clip || !existsSync(`public/video/${m.id}.mp4`)) continue;
  const it = porId.get(m.id) ?? { a: { id: m.id }, arquivo: "", capaUrl: "", publicar: true, manual: true };
  it.a.clip = m.id;
  porId.set(m.id, it);
}
for (const it of porId.values()) if (!it.manual && !it.a.clip && existsSync(`public/video/${it.a.id}.mp4`)) it.a.clip = it.a.id;

/* ---------------- gravar o JSON do site ---------------- */
const lista = [...porId.values()]
  .filter((it) => !it.manual || it.a.youtube || it.a.vimeo || it.a.resultados || it.a.clip)
  .map((it) => (it.manual ? { id: it.a.id, youtube: it.a.youtube, vimeo: it.a.vimeo, clip: it.a.clip, resultados: it.a.resultados } : it.a))
  .map((a) => JSON.parse(JSON.stringify(a))) // tira campos vazios
  .sort((x, y) => (x.n ?? "").localeCompare(y.n ?? "") || x.id.localeCompare(y.id));
const novo = JSON.stringify({ fonte, projetos: lista }, null, 2) + "\n";
const antigo = existsSync(OUT) ? readFileSync(OUT, "utf8") : "";
if (novo !== antigo) writeFileSync(OUT, novo);

/* ---------------- fila do operador ---------------- */
type Tarefa = { id: string; t: string; faltas: string[] };
const tarefas: Tarefa[] = [];
const todos = [
  ...MANUAL.map((m) => {
    const a = porId.get(m.id)?.a;
    return { ...m, youtube: m.youtube ?? a?.youtube, vimeo: m.vimeo ?? a?.vimeo, clip: m.clip ?? a?.clip, arquivo: porId.get(m.id)?.arquivo ?? "", novo: false };
  }),
  ...[...porId.values()].filter((i) => !i.manual).map((i) => ({ ...i.a, t: i.a.t!, arquivo: i.arquivo, novo: true })),
];
// prioridade: vídeo pronto esperando upload → projetos novos → o resto
const peso = (p: (typeof todos)[number]) => (p.arquivo && !p.youtube && !p.vimeo ? 0 : p.novo ? 1 : 2);
todos.sort((a, b) => peso(a) - peso(b));
for (const p of todos) {
  const faltas: string[] = [];
  if (!p.youtube && !p.vimeo)
    faltas.push(p.arquivo ? `**Subir o vídeo** \`${p.arquivo}\` no YouTube e colar o link no ${fonte}` : `**Vídeo:** subir no YouTube e colar o link no ${fonte}`);
  const capa = p.img === "head" && p.novo ? "" : p.img ?? ("n" in p && p.n ? "projetos/" + p.n.replace(".", "-") : "");
  if (!capa || !temImg(capa)) faltas.push(`**Capa:** salvar uma foto em \`public/images/auto/${p.id}.jpg\` (ou preencher "capa" no ${fonte})`);
  if (p.feat && !p.clip) faltas.push(`**Loop da thumb:** mp4 sem som, 3–7 s, 640×360 em \`public/video/${p.id}.mp4\` (o site liga sozinho na próxima sincronização)`);
  if (faltas.length) tarefas.push({ id: p.id, t: p.t, faltas });
}

const md = [
  "# Fila do operador",
  "",
  `_Gerado automaticamente por \`npm run projetos\` (fonte: ${fonte}). Não edite à mão — resolva no ${fonte} ou nos arquivos e rode de novo._`,
  "",
  identificados.length ? "## Conferir: vídeos identificados automaticamente no canal\n" : "",
  ...identificados.map((i) => `- [ ] **${i.t}** (\`${i.id}\`) → [${i.video.titulo}](https://youtu.be/${i.video.id}) — se estiver errado, coloque o link certo no ${fonte}`),
  identificados.length ? "" : "",
  `## A fazer (${tarefas.length} projetos)`,
  "",
  ...tarefas.flatMap((t) => [`### ${t.t} · \`${t.id}\``, ...t.faltas.map((f) => `- [ ] ${f}`), ""]),
  tarefas.length ? "" : "Nada pendente. 🎬",
].join("\n").replace(/\n{3,}/g, "\n\n");
const mdSemData = existsSync(FILA) ? readFileSync(FILA, "utf8") : "";
if (md !== mdSemData) writeFileSync(FILA, md);

/* ---------------- Notion: marcar status ---------------- */
if (usaNotion) {
  const prop = env.NOTION_STATUS_PROP || "Fila do site"; // coluna própria — não mexe no Status do seu fluxo
  const H = { Authorization: `Bearer ${env.NOTION_TOKEN}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" };
  const pend = new Set(tarefas.map((t) => t.id));
  for (const it of porId.values()) {
    const r = it.r;
    const tipo = r?.notionProps?.[prop]?.type;
    if (!r?.notionId || (tipo !== "select" && tipo !== "status")) continue;
    const alvo = pend.has(it.a.id) ? "Operador: subir" : "No site";
    if (String(r.linha[prop] ?? "") === alvo) continue;
    const props: Record<string, unknown> = { [prop]: { [tipo]: { name: alvo } } };
    // devolve pro Notion o vídeo achado no canal
    const ytProp = Object.keys(r.notionProps!).find((k) => chave(k) === "youtube" && r.notionProps![k].type === "url");
    if (ytProp && it.a.youtube && !r.linha[ytProp]) props[ytProp] = { url: `https://youtu.be/${it.a.youtube}` };
    const res = await fetch(`https://api.notion.com/v1/pages/${r.notionId}`, { method: "PATCH", headers: H, body: JSON.stringify({ properties: props }) });
    if (!res.ok) console.warn(`Notion: não consegui marcar "${it.a.t ?? it.a.id}" (${res.status}). Se "${prop}" for do tipo Status, crie as opções "Operador: subir" e "No site".`);
  }
}

console.log(`${lista.length} projetos no ${OUT} · ${identificados.length} vídeos identificados no canal · ${tarefas.length} pendências na ${FILA}`);
