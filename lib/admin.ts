import { redirect } from "next/navigation";
import { decideAccess, type OperatorStatus } from "./access";
import { adminEmails, hasServiceRole, ownerEmails } from "./env";
import { serviceClient, sessionClient } from "./supabase/server";

/**
 * Garante que quem está na página é um operador autorizado: sessão válida + e-mail confirmado +
 * (dono em OWNER_EMAILS | aprovado em /admin/operadores | listado em ADMIN_EMAILS), e não bloqueado.
 * Qualquer falha na checagem nega o acesso.
 */
export async function requireAdmin() {
  if (!hasServiceRole) redirect("/admin/login?erro=config");
  const { data } = await (await sessionClient()).auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email) redirect("/admin/login");

  let status: OperatorStatus | null = null;
  if (!ownerEmails.includes(email)) {
    const { data: row, error } = await serviceClient().from("operators").select("status").eq("email", email).maybeSingle();
    if (error && !adminEmails.includes(email)) redirect("/admin/login?erro=acesso");   // sem a tabela (migration 0008 não rodada): só ADMIN_EMAILS entra
    status = (row?.status as OperatorStatus | undefined) ?? null;
  }
  // Sem confirmação, alguém poderia criar conta com o e-mail de um operador (se o cadastro estiver aberto).
  const access = decideAccess({ email, confirmed: Boolean(data.user?.email_confirmed_at), owners: ownerEmails, admins: adminEmails, status });
  if (access === "pendente") redirect("/admin/login?erro=pendente");
  if (access === "negado") redirect("/admin/login?erro=acesso");
  return { email, isOwner: access === "dono" };
}

/** Só o dono (OWNER_EMAILS). Use em toda página e ação de /admin/operadores. */
export async function requireOwner() {
  const a = await requireAdmin();
  if (!a.isOwner) redirect("/admin?erro=dono");
  return a;
}

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
