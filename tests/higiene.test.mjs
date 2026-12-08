import { test } from "node:test";
import assert from "node:assert/strict";
import { limparTitulo, limparCliente, sugerir, sugerirTodos, dataDoNome } from "../lib/higiene.ts";

test("tira data e código de cliente e expande abreviação", () =>
  assert.equal(limparTitulo("06-03-26-PHA-VSTTEC-ESCOLA MUNICIPAL METODISTA SUZANA"), "Visita Técnica — Escola Municipal Metodista Suzana"));
test("põe acento e mantém siglas", () => assert.equal(limparTitulo("05-04-26-HILTON-DENUNCIA FB"), "Denúncia FB"));
test("formato entre colchetes", () =>
  assert.equal(limparTitulo("07-13-26-IDW-VT-AFROPUNK EXPERIENCE RIO DE JANEIRO [30s] [BASE LED]"), "Afropunk Experience Rio de Janeiro [30s] [base LED]"));
test("hífen no lugar de espaço", () => assert.equal(limparTitulo("05-11-26-VT-MARATONA-DA-BAHIA"), "Maratona da Bahia"));
test("motivo vira complemento", () => assert.equal(limparTitulo("08-07-26-IDW-JORJA SMITH SP YOUTUBE-motivo 1"), "Jorja Smith SP YouTube (Motivo 1)"));
test("junta grafias do cliente", () => {
  assert.equal(limparCliente("HILTON"), "Hilton Coelho");
  assert.equal(limparCliente("Chefe Taty Albano"), "Chef Taty Albano");
  assert.equal(limparCliente("42 POLEGADAS"), "42 Polegadas");
});
test("descobre cliente pelo código", () => assert.equal(limparCliente(null, "07-07-26-HC-DECUPAGEM CORTES PODCAST"), "Hilton Coelho"));
test("título bom não muda", () => {
  const s = sugerir({ title: "Bem Quisto", client: "ALFÃO" });
  assert.equal(s.mudaTitulo, false);
});
test("data do nome (MM-DD e DD-MM)", () => {
  assert.equal(dataDoNome("06-13-26-CONEXÃO BAHIA"), "13/06/26");
  assert.equal(dataDoNome("15-01-26-PHA-SENHOR DO BONFIM"), "15/01/26");
});
test("repetidos ganham a data", () => {
  const r = sugerirTodos([
    { id: "1", title: "06-13-26-CONEXÃO BAHIA", client: "42 POLEGADAS", notion: true },
    { id: "2", title: "06-20-26-CONEXÃO BAHIA", client: "42 POLEGADAS", notion: true },
  ]);
  assert.deepEqual(r.map(x => x.s.title), ["Conexão Bahia — 13/06/26", "Conexão Bahia — 20/06/26"]);
});
test("artista em maiúsculas fica", () => assert.equal(limparCliente("ALFÃO"), "ALFÃO"));
