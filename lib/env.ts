/** Supabase configurado? Sem ele o site usa os dados de exemplo (lib/seed-projects.json). */
export const hasSupabase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const hasServiceRole = hasSupabase && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

export const adminEmails = (process.env.ADMIN_EMAILS || "")
  .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);

/** Donos: sempre entram e são os únicos que aprovam operadores (/admin/operadores). */
export const ownerEmails = (process.env.OWNER_EMAILS || "")
  .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);

/** Aponta o erro mais comum: colocar a chave "anon/publishable" no lugar da "service_role/secret". Lê só o tipo da chave, nunca o valor. */
export function serviceKeyProblem(): string | null {
  const k = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  if (k.startsWith("sb_publishable_")) return "publishable";
  if (k.split(".").length === 3) {
    try {
      const role = JSON.parse(Buffer.from(k.split(".")[1], "base64url").toString()).role;
      if (role && role !== "service_role") return String(role);
    } catch { /* chave em outro formato */ }
  }
  return null;
}
