/** Regra de acesso ao painel — função pura (sem I/O), testada em tests/access.test.mjs. */
export type OperatorStatus = "pendente" | "aprovado" | "bloqueado";
export type Access = { ok: true; owner: boolean } | { ok: false; erro: "acesso" | "pendente" };

export function decideAccess(i: {
  email: string;
  confirmed: boolean;
  ownerEmails: string[];
  adminEmails: string[];
  status: OperatorStatus | null;   // linha em public.operators (null = sem linha)
}): Access {
  const email = i.email.trim().toLowerCase();
  if (!email || !i.confirmed) return { ok: false, erro: "acesso" };      // sem e-mail confirmado ninguém entra
  if (i.ownerEmails.includes(email)) return { ok: true, owner: true };   // dono sempre entra
  if (i.status === "bloqueado") return { ok: false, erro: "acesso" };    // bloqueio vale mesmo para ADMIN_EMAILS
  if (i.status === "aprovado") return { ok: true, owner: false };
  if (i.adminEmails.includes(email)) return { ok: true, owner: false };  // ADMIN_EMAILS = já aprovados
  if (i.status === "pendente") return { ok: false, erro: "pendente" };
  return { ok: false, erro: "acesso" };
}
