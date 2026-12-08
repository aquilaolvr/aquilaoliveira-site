"use server";
import { adminEmails, hasServiceRole, ownerEmails } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";

const MAX_PENDENTES = 50;   // trava contra quem tenta encher a lista de pedidos

/**
 * Primeiro acesso: qualquer e-mail pode pedir. A conta é criada (sem senha) e o pedido fica "pendente":
 * o link de senha chega por e-mail, mas o painel só abre depois que o dono aprovar em /admin/operadores.
 * Sempre responde igual, para não revelar quem é operador.
 */
export async function criarAcesso(email: string): Promise<{ ok: boolean; config?: boolean }> {
  if (!hasServiceRole) return { ok: false, config: true };
  const e = String(email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) || e.length > 254) return { ok: true };
  const db = serviceClient();
  // dono e ADMIN_EMAILS já são aprovados: não entram na lista de pendentes
  if (!ownerEmails.includes(e) && !adminEmails.includes(e)) {
    const { count } = await db.from("operators").select("email", { count: "exact", head: true }).eq("status", "pendente");
    if ((count ?? 0) >= MAX_PENDENTES) return { ok: true };
    // só cria o pedido se ainda não existir: pedir de novo nunca desbloqueia nem altera quem já foi avaliado
    await db.from("operators").upsert({ email: e, status: "pendente" }, { onConflict: "email", ignoreDuplicates: true });
  }
  // se a conta já existe, o Supabase recusa — tudo bem, o link de senha segue valendo
  await db.auth.admin.createUser({ email: e, email_confirm: true }).catch(() => null);
  return { ok: true };
}
