import { test } from "node:test";
import assert from "node:assert/strict";
import { sugerirTitulo, slugify } from "../lib/titulo.ts";

test("tira data e código", () => assert.equal(sugerirTitulo("01-13-25-VJ-CAIXA CULTURAL-MAPPING LICEU"), "Caixa Cultural — Mapping Liceu"));
test("tira vários códigos e mantém conectivos em minúscula", () =>
  assert.equal(sugerirTitulo("07-13-26-IDW-VT-AFROPUNK EXPERIENCE RIO DE JANEIRO [30s]"), "Afropunk Experience Rio de Janeiro [30s]"));
test("nome sem código curto fica inteiro", () => assert.equal(sugerirTitulo("01-12-26-HILTON COELHO-ANIMAÇÃO PROJETOS"), "Hilton Coelho — Animação Projetos"));
test("nome sem data", () => assert.equal(sugerirTitulo("SESI ESCOLA DE HERÓIS"), "Sesi Escola de Heróis"));
test("slug sem acento", () => assert.equal(slugify("Animação — Projetos!"), "animacao-projetos"));
