import { test } from "node:test";
import assert from "node:assert/strict";

const { classificarOrigem, validarEvento, agregarAcessos, fmtDuracao } = await import("../lib/analytics.ts");

test("classificarOrigem prioriza UTM, depois referrer externo e ignora próprio domínio", () => {
  assert.deepEqual(classificarOrigem("https://l.instagram.com/", "instagram", "bio", "aquilaoliveira.com"), {
    origem: "Instagram (bio)",
    referrerHost: "l.instagram.com",
  });
  assert.deepEqual(classificarOrigem("https://www.google.com.br/search?q=aquila", null, null, "aquilaoliveira.com"), {
    origem: "Google",
    referrerHost: "google.com.br",
  });
  assert.deepEqual(classificarOrigem("https://aquilaoliveira.com/projetos", null, null, "aquilaoliveira.com"), {
    origem: "Direto",
    referrerHost: null,
  });
  assert.deepEqual(classificarOrigem(null, null, null, "aquilaoliveira.com"), {
    origem: "Direto",
    referrerHost: null,
  });
});

test("validarEvento rejeita /admin, eventos fora da lista e sessões inválidas", () => {
  assert.equal(validarEvento({ sessao: "abc12345", evento: "pagina_ver", pagina: "/admin/dashboard" }), null);
  assert.equal(validarEvento({ sessao: "abc12345", evento: "evento_inventado", pagina: "/" }), null);
  assert.equal(validarEvento({ sessao: "123", evento: "pagina_ver", pagina: "/" }), null);

  const ok = validarEvento({
    sessao: "sess_123456",
    evento: "projeto_clique",
    pagina: "/",
    referrer: "https://l.instagram.com/",
    dispositivo: "celular",
    dados: { slug: "afropunk-brasil", origem: "carrossel", vazio: "" },
  }, "aquilaoliveira.com");
  assert.deepEqual(ok, {
    sessao: "sess_123456",
    evento: "projeto_clique",
    pagina: "/",
    origem: "Instagram",
    referrer: "l.instagram.com",
    dispositivo: "celular",
    dados: { slug: "afropunk-brasil", origem: "carrossel" },
  });
});

test("agregarAcessos consolida visitas, sessões, origem, tempo médio, projetos, filtros, vídeos e saúde", () => {
  const rows = [
    { criado_em: "2026-12-10T10:00:00Z", sessao: "s1", evento: "pagina_ver", pagina: "/", origem: "Instagram", referrer: "l.instagram.com", dispositivo: "celular", dados: {} },
    { criado_em: "2026-12-10T10:00:01Z", sessao: "s1", evento: "saude_site", pagina: "/", origem: "Instagram", referrer: null, dispositivo: "celular", dados: { tipo: "carrossel_pronto", detalhe: "lite", ms: 400 } },
    { criado_em: "2026-12-10T10:00:20Z", sessao: "s1", evento: "projeto_clique", pagina: "/", origem: "Instagram", referrer: null, dispositivo: "celular", dados: { slug: "olodum", origem: "carrossel" } },
    { criado_em: "2026-12-10T10:00:21Z", sessao: "s1", evento: "pagina_tempo", pagina: "/", origem: "Instagram", referrer: null, dispositivo: "celular", dados: { segundos: 20 } },
    { criado_em: "2026-12-10T10:00:22Z", sessao: "s1", evento: "pagina_ver", pagina: "/projeto/olodum", origem: "Instagram", referrer: null, dispositivo: "celular", dados: {} },
    { criado_em: "2026-12-10T10:00:22Z", sessao: "s1", evento: "projeto_ver", pagina: "/projeto/olodum", origem: "Instagram", referrer: null, dispositivo: "celular", dados: { slug: "olodum", cliente: "Olodum" } },
    { criado_em: "2026-12-10T10:00:30Z", sessao: "s1", evento: "video_interacao", pagina: "/projeto/olodum", origem: "Instagram", referrer: null, dispositivo: "celular", dados: { slug: "olodum", local: "projeto", acao: "som" } },
    { criado_em: "2026-12-10T10:00:40Z", sessao: "s1", evento: "video_interacao", pagina: "/projeto/olodum", origem: "Instagram", referrer: null, dispositivo: "celular", dados: { slug: "olodum", local: "projeto", acao: "progresso", marco: 50 } },
    { criado_em: "2026-12-10T10:01:00Z", sessao: "s2", evento: "pagina_ver", pagina: "/projetos", origem: "Google", referrer: "google.com", dispositivo: "computador", dados: {} },
    { criado_em: "2026-12-10T10:01:10Z", sessao: "s2", evento: "filtro_projetos", pagina: "/projetos", origem: "Google", referrer: null, dispositivo: "computador", dados: { filtro: "clipe", tipo: "categoria", resultados: 0 } },
    { criado_em: "2026-12-10T10:01:20Z", sessao: "s2", evento: "saude_site", pagina: "/antigo", origem: "Google", referrer: null, dispositivo: "computador", dados: { tipo: "404", detalhe: "/antigo" } },
    { criado_em: "2026-12-10T10:01:40Z", sessao: "s2", evento: "pagina_tempo", pagina: "/projetos", origem: "Google", referrer: null, dispositivo: "computador", dados: { segundos: 40 } },
  ];

  const r = agregarAcessos(rows);
  assert.equal(r.visitas, 3);
  assert.equal(r.sessoes, 2);
  assert.equal(r.tempoMedioSeg, 30);
  assert.equal(r.celularPct, 50);
  assert.equal(r.projetosAbertos, 1);
  assert.equal(r.cliquesProjeto, 1);
  assert.equal(r.carrosselMsMedio, 400);
  assert.deepEqual(r.porOrigem, [{ k: "Instagram", v: 1 }, { k: "Google", v: 1 }]);
  assert.deepEqual(r.projetosMaisAbertos, [{ k: "olodum", v: 1, sub: "Olodum" }]);
  assert.deepEqual(r.filtrosMaisUsados, [{ k: "clipe", v: 1, sub: "1× sem resultado" }]);
  assert.equal(r.videoResumo.som, 1);
  assert.equal(r.videoResumo.marcos[50], 1);
  assert.deepEqual(r.erros404, [{ k: "/antigo", v: 1 }]);
});

test("fmtDuracao formata segundos e minutos corretamente", () => {
  assert.equal(fmtDuracao(0), "0s");
  assert.equal(fmtDuracao(42), "42s");
  assert.equal(fmtDuracao(125), "2m 5s");
});
