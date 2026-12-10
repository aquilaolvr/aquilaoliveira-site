import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";

const { assinarR2 } = await import("../lib/r2.ts");
const cfg = { account: "acc", key: "AKID", secret: "SEGREDO", bucket: "aquila-media" };
const agora = new Date("2026-12-09T12:00:00Z");

test("cabeçalho Authorization igual ao do worker (worker/storage.py sign_v4, validado no vetor da AWS)", () => {
  const r = assinarR2("HEAD", "marcas/x/logo a.png", { cfg, agora });
  assert.equal(r.url, "https://acc.r2.cloudflarestorage.com/aquila-media/marcas/x/logo%20a.png");
  assert.equal(r.headers["x-amz-date"], "20261209T120000Z");
  assert.equal(r.headers.Authorization,
    "AWS4-HMAC-SHA256 Credential=AKID/20261209/auto/s3/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, " +
    "Signature=4f3de977774f5f0b1dae39679e4535c26d59ac6fa1a7dbfc712afff06f5472b0");
});

test("link pré-assinado de PUT: parâmetros e assinatura conferem", () => {
  const u = new URL(assinarR2("PUT", "galeria/foto-1.webp", { cfg, agora, presign: true, expira: 600 }).url);
  assert.equal(u.pathname, "/aquila-media/galeria/foto-1.webp");
  const q = Object.fromEntries(u.searchParams);
  assert.equal(q["X-Amz-Credential"], "AKID/20261209/auto/s3/aws4_request");
  assert.equal(q["X-Amz-Expires"], "600");
  assert.equal(q["X-Amz-SignedHeaders"], "host");
  // recalcula a assinatura de forma independente
  const canonQs = Object.keys(q).filter(k => k !== "X-Amz-Signature").sort()
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(q[k])}`).join("&");
  const canon = `PUT\n${u.pathname}\n${canonQs}\nhost:${u.host}\n\nhost\nUNSIGNED-PAYLOAD`;
  const h = s => createHash("sha256").update(s).digest("hex"), m = (k, s) => createHmac("sha256", k).update(s).digest();
  const k = m(m(m(m("AWS4SEGREDO", "20261209"), "auto"), "s3"), "aws4_request");
  const esperado = createHmac("sha256", k)
    .update(`AWS4-HMAC-SHA256\n20261209T120000Z\n20261209/auto/s3/aws4_request\n${h(canon)}`).digest("hex");
  assert.equal(q["X-Amz-Signature"], esperado);
});

test("sem configuração, recusa assinar", () => {
  for (const v of ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"]) delete process.env[v];
  assert.throws(() => assinarR2("PUT", "x"), /não configurado/);
});
