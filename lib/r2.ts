/** Assinatura AWS SigV4 para o S3 do Cloudflare R2 (região "auto"). Sem dependências: dá para testar com node --test. */
import { createHash, createHmac } from "node:crypto";

export const r2Config = () => {
  const account = process.env.R2_ACCOUNT_ID, key = process.env.R2_ACCESS_KEY_ID, secret = process.env.R2_SECRET_ACCESS_KEY;
  return account && key && secret ? { account, key, secret, bucket: process.env.R2_BUCKET || "aquila-media" } : null;
};

// ---------- AWS SigV4 (S3 do R2) ----------
const sha256 = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");
const hmac = (k: string | Buffer, s: string) => createHmac("sha256", k).update(s).digest();
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const encPath = (key: string) => key.split("/").map(enc).join("/");

function assinatura(secret: string, amz: string, escopo: string, canonica: string) {
  const k = hmac(hmac(hmac(hmac("AWS4" + secret, amz.slice(0, 8)), "auto"), "s3"), "aws4_request");
  return createHmac("sha256", k).update(`AWS4-HMAC-SHA256\n${amz}\n${escopo}\n${sha256(canonica)}`).digest("hex");
}

/** Monta a requisição assinada: `query` (link pré-assinado) ou cabeçalho Authorization. Exportada para os testes. */
export function assinarR2(metodo: string, chave: string, opts: { agora?: Date; expira?: number; presign?: boolean;
  cfg?: { account: string; key: string; secret: string; bucket: string } } = {}): { url: string; headers: Record<string, string> } {
  const cfg = opts.cfg ?? r2Config();
  if (!cfg) throw new Error("R2 não configurado");
  const host = `${cfg.account}.r2.cloudflarestorage.com`;
  const caminho = `/${cfg.bucket}/${encPath(chave)}`;
  const amz = (opts.agora ?? new Date()).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const data = amz.slice(0, 8), escopo = `${data}/auto/s3/aws4_request`, cred = `${cfg.key}/${escopo}`;
  if (opts.presign) {
    const q: Record<string, string> = {
      "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Credential": cred, "X-Amz-Date": amz,
      "X-Amz-Expires": String(opts.expira ?? 600), "X-Amz-SignedHeaders": "host",
    };
    const qs = Object.keys(q).sort().map(k => `${enc(k)}=${enc(q[k])}`).join("&");
    const canon = `${metodo}\n${caminho}\n${qs}\nhost:${host}\n\nhost\nUNSIGNED-PAYLOAD`;
    return { url: `https://${host}${caminho}?${qs}&X-Amz-Signature=${assinatura(cfg.secret, amz, escopo, canon)}`, headers: {} };
  }
  const payload = sha256("");
  const canon = `${metodo}\n${caminho}\n\nhost:${host}\nx-amz-content-sha256:${payload}\nx-amz-date:${amz}\n\nhost;x-amz-content-sha256;x-amz-date\n${payload}`;
  const sig = assinatura(cfg.secret, amz, escopo, canon);
  return {
    url: `https://${host}${caminho}`,
    headers: {
      "x-amz-date": amz, "x-amz-content-sha256": payload,
      Authorization: `AWS4-HMAC-SHA256 Credential=${cred}, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=${sig}`,
    },
  };
}
