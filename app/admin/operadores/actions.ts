"use server";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/admin";
import { ownerEmails } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";

/** Aprovar / bloquear. Ação de servidor é endpoint público: confere o dono aqui, não só na página. */
export async function decidir(form: FormData) {
  const { email: dono } = await requireOwner();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const status = String(form.get("status") ?? "");
  if (status !== "aprovado" && status !== "bloqueado") return;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return;
  if (ownerEmails.includes(email)) return;   // o dono nunca é bloqueado
  await serviceClient().from("operators").upsert({ email, status, aprovado_por: dono }, { onConflict: "email" });
  revalidatePath("/admin/operadores");
}
