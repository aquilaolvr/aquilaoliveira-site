// Busca views, curtidas e comentários públicos dos vídeos do YouTube listados
// em src/data/projetos.ts (campo "youtube") e grava em public/data/resultados.json.
// Roda todo dia pelo GitHub Actions (.github/workflows/resultados.yml).
// Precisa da variável de ambiente YOUTUBE_API_KEY (chave grátis do Google Cloud,
// com a "YouTube Data API v3" ativada). Sem a chave, não altera nada.
//
// Rodar à mão:  YOUTUBE_API_KEY=... npm run resultados
import { readFileSync, writeFileSync } from "node:fs";
import { P } from "../src/data/projetos.ts";

const KEY = process.env.YOUTUBE_API_KEY;
const OUT = "public/data/resultados.json";

type Linha = { views?: number; curtidas?: number; comentarios?: number; fonte: string; atualizado: string };
type Arquivo = { atualizado: string | null; projetos: Record<string, Linha> };

const projetos = P.filter((p) => p.video);

let atual: Arquivo = { atualizado: null, projetos: {} };
try {
  atual = JSON.parse(readFileSync(OUT, "utf8"));
} catch {}

if (!projetos.length) {
  console.log("Nenhum projeto com YouTube.");
  process.exit(0);
}
if (!KEY) {
  console.log("Sem YOUTUBE_API_KEY — nada atualizado.");
  process.exit(0);
}

const ids = [...new Set(projetos.map((p) => p.video!))];
const stats: Record<string, { viewCount?: string; likeCount?: string; commentCount?: string }> = {};
for (let i = 0; i < ids.length; i += 50) {
  const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${ids.slice(i, i + 50).join(",")}&key=${KEY}`;
  const res = await fetch(url);
  if (!res.ok) {
    console.error("Erro do YouTube:", res.status, await res.text());
    process.exit(1);
  }
  for (const v of (await res.json()).items || []) stats[v.id] = v.statistics;
}

const agora = new Date().toISOString();
const projetosOut = { ...atual.projetos };
const num = (v?: string) => (v == null ? undefined : Number(v));
for (const p of projetos) {
  const s = stats[p.video!];
  if (!s) {
    console.warn(`Vídeo não encontrado ou privado: ${p.id} (${p.video})`);
    continue;
  }
  projetosOut[p.id] = {
    views: num(s.viewCount),
    curtidas: num(s.likeCount), // pode faltar se o canal esconder curtidas
    comentarios: num(s.commentCount), // pode faltar se os comentários estiverem desativados
    fonte: "YouTube",
    atualizado: agora,
  };
  console.log(`${p.id}: ${s.viewCount} views`);
}
// remove projetos que não têm mais YouTube
for (const id of Object.keys(projetosOut)) if (!projetos.some((p) => p.id === id)) delete projetosOut[id];

writeFileSync(OUT, JSON.stringify({ atualizado: agora, projetos: projetosOut }, null, 2) + "\n");
