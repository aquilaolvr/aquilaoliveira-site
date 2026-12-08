"use server";
import { adminEmails, hasServiceRole, ownerEmails } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";

const MAX_PENDENTES = 50;   // trava contra quem tentar encher a fila com e-mails inventados

/**
 * Primeiro acesso: qualquer e-mail pode pedir. Cria a conta (sem senha) e, se o e-mail não for do dono nem estiver em
 * ADMIN_EMAILS, registra como "pendente" — o painel (requireAdmin) só libera depois que o dono aprovar em /admin/operadores.
 * O link de "criar senha" é enviado pela tela; só quem tem acesso à caixa de entrada consegue usá-lo.
 * Sempre responde igual, para não revelar quem é operador nem o status de ninguém.
 */
export async function criarAcesso(email: string): Promise<{ ok: boolean; config?: boolean }> {
  if (!hasServiceRole) return { ok: false, config: true };
  const e = String(email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 254) return { ok: true };
  const db = serviceClient();

  if (!ownerEmails.includes(e) && !adminEmails.includes(e)) {
    const { data: row } = await db.from("operators").select("status").eq("email", e).maybeSingle();
    if (row?.status === "bloqueado") return { ok: true };            // bloqueado: nem conta nova
    if (!row) {
      const { count } = await db.from("operators").select("email", { count: "exact", head: true }).eq("status", "pendente");
      if ((count ?? 0) >= MAX_PENDENTES) return { ok: true };
      // ignoreDuplicates: nunca rebaixa "aprovado"/"bloqueado" para "pendente"
      await db.from("operators").upsert({ email: e, status: "pendente" }, { onConflict: "email", ignoreDuplicates: true });
    }
  }
  // se a conta já existe, o Supabase recusa — tudo bem, o link de senha segue valendo
  await db.auth.admin.createUser({ email: e, email_confirm: true }).catch(() => null);
  return { ok: true };
}
