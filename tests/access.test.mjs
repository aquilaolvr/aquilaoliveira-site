// Regra de acesso ao painel (node --test tests/). Importa o .ts direto (Node 22+).
import { test } from "node:test";
import assert from "node:assert/strict";
import { decideAccess } from "../lib/access.ts";

const base = { confirmed: true, owners: ["dono@x.com"], admins: ["velho@x.com"], status: null };
const d = o => decideAccess({ ...base, ...o });

test("pendente não entra", () => assert.equal(d({ email: "novo@x.com", status: "pendente" }), "pendente"));
test("aprovado entra", () => assert.equal(d({ email: "novo@x.com", status: "aprovado" }), "operador"));
test("bloqueado não entra", () => assert.equal(d({ email: "novo@x.com", status: "bloqueado" }), "negado"));
test("conta qualquer sem pedido não entra (cadastro aberto / link vazado)", () => assert.equal(d({ email: "intruso@x.com" }), "negado"));
test("e-mail não confirmado não entra, mesmo aprovado ou dono", () => {
  assert.equal(d({ email: "novo@x.com", status: "aprovado", confirmed: false }), "negado");
  assert.equal(d({ email: "dono@x.com", confirmed: false }), "negado");
});
test("sem e-mail não entra", () => assert.equal(d({ email: undefined }), "negado"));
test("ADMIN_EMAILS continua entrando sem linha na tabela", () => assert.equal(d({ email: "velho@x.com" }), "operador"));
test("bloqueio vale também para ADMIN_EMAILS", () => assert.equal(d({ email: "velho@x.com", status: "bloqueado" }), "negado"));
test("dono entra sempre e não é bloqueável", () => {
  assert.equal(d({ email: "dono@x.com" }), "dono");
  assert.equal(d({ email: "dono@x.com", status: "bloqueado" }), "dono");
});
test("maiúsculas no e-mail não enganam", () => assert.equal(d({ email: "DONO@X.com" }), "dono"));
test("lista vazia de donos não promove ninguém", () => assert.equal(d({ email: "dono@x.com", owners: [] }), "negado"));
