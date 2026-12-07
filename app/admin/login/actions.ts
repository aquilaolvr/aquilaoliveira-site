"use server";
import { adminEmails, hasServiceRole } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";

/**
 * Primeiro acesso de um operador: cria a conta (sem senha) só se o e-mail estiver em ADMIN_EMAILS.
 * Depois a tela pede o link de "criar senha" por e-mail — só quem tem acesso à caixa de entrada entra.
 * Sempre responde igual, para não revelar quem é operador.
 */
export async function criarAcesso(email: string): Promise<{ ok: boolean; config?: boolean }> {
  if (!hasServiceRole) return { ok: false, config: true };
  const e = String(email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 254) return { ok: true };
  if (!adminEmails.includes(e)) return { ok: true };
  // se a conta já existe, o Supabase recusa — tudo bem, o link de senha segue valendo
  await serviceClient().auth.admin.createUser({ email: e, email_confirm: true }).catch(() => null);
  return { ok: true };
}
