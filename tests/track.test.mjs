import { test } from "node:test";
import assert from "node:assert/strict";

const { cleanParams, nextMilestones, track, flushTrackQueue, _resetTrackQueue } = await import("../lib/track.ts");

test("cleanParams remove vazios e preserva números (inclusive zero)", () => {
  assert.deepEqual(
    cleanParams({ slug: "olodum", cliente: "", categoria: undefined, resultados: 0, ativo: false }),
    { slug: "olodum", resultados: 0, ativo: false },
  );
});

test("nextMilestones retorna marcos atingidos sem repetir os já enviados", () => {
  const sent = new Set([25]);
  assert.deepEqual(nextMilestones(0.6, sent), [50]);
  sent.add(50);
  assert.deepEqual(nextMilestones(1, sent), [75, 100]);
  assert.deepEqual(nextMilestones(0, new Set()), []);
  assert.deepEqual(nextMilestones(Number.NaN, new Set()), []);
});

test("track envia evento para GA4 e Clarity com parâmetros limpos", () => {
  _resetTrackQueue();
  const ga = [];
  const cl = [];
  const win = {
    location: { pathname: "/projetos" },
    gtag: (...a) => ga.push(a),
    clarity: (...a) => cl.push(a),
  };
  track("projeto_clique", { slug: "afropunk-brasil", origem: "carrossel" }, win);
  assert.deepEqual(ga, [["event", "projeto_clique", { slug: "afropunk-brasil", origem: "carrossel" }]]);
  assert.deepEqual(cl, [["event", "projeto_clique"], ["set", "ultimo_projeto", "afropunk-brasil"]]);
});

test("track ignora completamente rotas de /admin", () => {
  _resetTrackQueue();
  const ga = [];
  const win = { location: { pathname: "/admin/projetos/123" }, gtag: (...a) => ga.push(a) };
  track("navegacao_clique", { destino: "/projetos", local: "menu" }, win);
  assert.equal(ga.length, 0);
});

test("track enfileira eventos antes do carregamento e flushTrackQueue envia depois", () => {
  _resetTrackQueue();
  const ga = [];
  track("saude_site", { tipo: "carrossel_pronto", detalhe: "webgl", ms: 210 }, { location: { pathname: "/" } });
  assert.equal(ga.length, 0);
  flushTrackQueue({ location: { pathname: "/" }, gtag: (...a) => ga.push(a) });
  assert.deepEqual(ga, [["event", "saude_site", { tipo: "carrossel_pronto", detalhe: "webgl", ms: 210 }]]);
  // Segundo flush não reenvia
  flushTrackQueue({ location: { pathname: "/" }, gtag: (...a) => ga.push(a) });
  assert.equal(ga.length, 1);
});

test("erros em gtag/clarity nunca quebram o site", () => {
  _resetTrackQueue();
  const win = {
    location: { pathname: "/" },
    gtag: () => { throw new Error("bloqueado"); },
    clarity: () => { throw new Error("bloqueado"); },
  };
  assert.doesNotThrow(() => track("saude_site", { tipo: "404", detalhe: "/inexistente" }, win));
});
