"use server";
import { requireAdmin } from "@/lib/admin";
import { dispatchWorker } from "@/lib/worker";

/** Pede ao worker (GitHub Actions) para buscar os números agora, sem esperar a rodada diária. */
export async function atualizarNumeros(): Promise<{ ok: boolean }> {
  await requireAdmin();
  return { ok: await dispatchWorker("metricas") };
}
