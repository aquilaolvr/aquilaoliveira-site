import { notFound, redirect } from "next/navigation";
import { decideAccess, type OperatorStatus } from "./access";
import { adminEmails, hasServiceRole, ownerEmails } from "./env";
import { serviceClient, sessionClient } from "./supabase/server";

/**
 * Garante que quem está na página pode usar o painel:
 * sessão válida + e-mail confirmado + (dono | ADMIN_EMAILS | aprovado em `operators`), e não bloqueado.
 */
export async function requireAdmin() {
  if (!hasServiceRole) redirect("/admin/login?erro=config");
  const { data } = await (await sessionClient()).auth.getUser();
  const email = data.user?.email?.toLowerCase();
  if (!email) redirect("/admin/login");

  let status: OperatorStatus | null = null;
  if (!ownerEmails.includes(email)) {
    // Falha ao ler a tabela (ex.: migração 0006 ainda não aplicada) => sem linha: valem só OWNER_EMAILS/ADMIN_EMAILS.
    const { data: row } = await serviceClient().from("operators").select("status").eq("email", email).maybeSingle();
    status = (row?.status as OperatorStatus | undefined) ?? null;
  }
  // Sem confirmação, alguém poderia criar conta com o e-mail de um operador (se o cadastro estiver aberto).
  const r = decideAccess({ email, confirmed: Boolean(data.user?.email_confirmed_at), ownerEmails, adminEmails, status });
  if (!r.ok) redirect(`/admin/login?erro=${r.erro}`);
  return { email, owner: r.owner };
}

/** Só o dono (OWNER_EMAILS). Para os demais a página nem existe. */
export async function requireOwner() {
  const a = await requireAdmin();
  if (!a.owner) notFound();
  return a;
}

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
