"use server";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/admin";
import { ownerEmails } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";

/** Aprovar / bloquear / voltar para pendente. Só o dono; o e-mail do dono nunca muda. */
export async function mudarStatus(form: FormData) {
  const { email: dono } = await requireOwner();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const status = String(form.get("status") ?? "");
  if (!email || ownerEmails.includes(email) || !["aprovado", "bloqueado", "pendente"].includes(status)) return;
  await serviceClient().from("operators")
    .update({ status, aprovado_por: status === "aprovado" ? dono : null })
    .eq("email", email);
  revalidatePath("/admin/operadores");
}
