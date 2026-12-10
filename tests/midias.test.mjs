import { test } from "node:test";
import assert from "node:assert/strict";
import { intercalar, limpaMidias, midiasDe } from "../lib/midias.ts";

test("sem mídias cadastradas, usa as fotos antigas com as 2 primeiras na home", () => {
  const ms = midiasDe({ stills: ["/a.webp", "/b.webp", "/c.webp"] });
  assert.deepEqual(ms.map(m => m.home), [true, true, false]);
});

test("limpa entradas inválidas e repetidas; vídeo nunca vai para a home", () => {
  const ms = limpaMidias([{ tipo: "foto", url: "https://x/a.webp" }, { tipo: "foto", url: "https://x/a.webp" },
    { tipo: "video", url: "https://x/v.mp4", home: true }, { tipo: "gif", url: "https://x/g" }, { tipo: "foto", url: "javascript:1" }]);
  assert.equal(ms.length, 2);
  assert.equal(ms[1].home, false);
});

test("intercala parágrafos com grupos de mídia e põe a sobra no fim", () => {
  const ms = Array.from({ length: 5 }, (_, i) => ({ tipo: "foto", url: `/f${i}.webp` }));
  const b = intercalar("Um.\n\nDois.", limpaMidias(ms));
  assert.deepEqual(b.map(x => x.tipo), ["texto", "galeria", "texto", "galeria"]);
  assert.equal(b.filter(x => x.tipo === "galeria").flatMap(x => x.midias).length, 5);
});

test("um parágrafo só: texto e depois toda a galeria", () => {
  const b = intercalar("Só um.", limpaMidias([{ tipo: "video", url: "/v.mp4" }]));
  assert.deepEqual(b.map(x => x.tipo), ["texto", "galeria"]);
});
