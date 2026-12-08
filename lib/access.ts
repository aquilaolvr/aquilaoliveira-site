/** Regra de acesso ao painel — função pura (sem banco), testada em tests/access.test.mjs. */
export type OperatorStatus = "pendente" | "aprovado" | "bloqueado";
export type Access = "dono" | "operador" | "pendente" | "negado";

export function decideAccess(i: {
  email: string | undefined;
  confirmed: boolean;
  owners: string[];
  admins: string[];
  status: OperatorStatus | null;   // linha da tabela operators (null = não existe)
}): Access {
  const email = i.email?.trim().toLowerCase();
  if (!email || !i.confirmed) return "negado";          // sem e-mail confirmado ninguém entra
  if (i.owners.includes(email)) return "dono";           // dono nunca é bloqueado
  if (i.status === "bloqueado") return "negado";         // bloqueio vale até para quem está em ADMIN_EMAILS
  if (i.admins.includes(email) || i.status === "aprovado") return "operador";
  if (i.status === "pendente") return "pendente";
  return "negado";                                       // conta qualquer, sem pedido nem aprovação
}
