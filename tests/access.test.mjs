// Regra de acesso ao painel (lib/access.ts) — node --experimental-strip-types --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { decideAccess } from "../lib/access.ts";

const ownerEmails = ["dono@x.com"], adminEmails = ["velho@x.com"];
const go = (email, status, confirmed = true) => decideAccess({ email, confirmed, ownerEmails, adminEmails, status });

test("pendente não entra e recebe a mensagem de aguardando aprovação", () => {
  assert.deepEqual(go("novo@x.com", "pendente"), { ok: false, erro: "pendente" });
});
test("aprovado entra (sem ser dono)", () => assert.deepEqual(go("novo@x.com", "aprovado"), { ok: true, owner: false }));
test("bloqueado não entra", () => assert.deepEqual(go("novo@x.com", "bloqueado"), { ok: false, erro: "acesso" }));
test("e-mail sem linha e fora das listas não entra", () => assert.deepEqual(go("alguem@x.com", null), { ok: false, erro: "acesso" }));
test("dono sempre entra e é owner (mesmo bloqueado por engano na tabela)", () => {
  assert.deepEqual(go("dono@x.com", null), { ok: true, owner: true });
  assert.deepEqual(go("dono@x.com", "bloqueado"), { ok: true, owner: true });
});
test("ADMIN_EMAILS continua valendo como já aprovado, mas não é dono", () => {
  assert.deepEqual(go("velho@x.com", null), { ok: true, owner: false });
  assert.deepEqual(go("velho@x.com", "pendente"), { ok: true, owner: false });
});
test("bloquear um e-mail de ADMIN_EMAILS funciona", () => assert.deepEqual(go("velho@x.com", "bloqueado"), { ok: false, erro: "acesso" }));
test("maiúsculas/espaços no e-mail não burlam a regra", () => {
  assert.deepEqual(go(" DONO@X.com ", null), { ok: true, owner: true });
  assert.deepEqual(go("Novo@X.com", "bloqueado"), { ok: false, erro: "acesso" });
});
test("link vazado: sessão válida de e-mail pendente/sem linha/bloqueado não dá acesso", () => {
  // um link de recuperação vazado só entrega uma sessão (confirmada) desse e-mail — o acesso depende do status
  for (const status of ["pendente", "bloqueado", null]) assert.equal(go("vitima@x.com", status).ok, false);
});
test("e-mail não confirmado nunca entra, nem dono nem aprovado", () => {
  for (const e of ["dono@x.com", "velho@x.com", "novo@x.com"]) assert.equal(go(e, "aprovado", false).ok, false);
});
test("sem e-mail na sessão não entra", () => assert.equal(go("", "aprovado").ok, false));

// Toda página, ação e rota do painel precisa chamar requireAdmin()/requireOwner()
function walk(d) { return readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; }); }
test("páginas, ações e rotas do painel chamam requireAdmin/requireOwner", () => {
  const livres = new Set(["app/admin/layout.tsx", "app/admin/loading.tsx", "app/admin/login/page.tsx", "app/admin/login/actions.ts",
    "app/admin/redefinir/page.tsx", "app/admin/auth/callback/route.ts", "app/admin/projetos/[id]/loading.tsx", "app/admin/projetos/[id]/UseSuggestion.tsx", "app/api/frameio/webhook/route.ts"]);   // webhook: assinatura HMAC
  const files = [...walk("app/admin"), ...walk("app/api/frameio")].filter(f => /(page|actions|route)\.tsx?$/.test(f) && !livres.has(f));
  assert.ok(files.length >= 5);
  for (const f of files) assert.match(readFileSync(f, "utf8"), /require(Admin|Owner)\(/, `${f} sem requireAdmin()`);
  assert.match(readFileSync("app/admin/operadores/page.tsx", "utf8"), /requireOwner\(/);
  assert.match(readFileSync("app/admin/operadores/actions.ts", "utf8"), /requireOwner\(/);
});
