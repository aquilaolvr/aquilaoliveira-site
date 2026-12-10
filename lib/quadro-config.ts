import { OBRIGATORIOS_PADRAO } from "./quadro";
import { serviceClient } from "./supabase/server";

/** Campos obrigatórios escolhidos na planilha; sem a tabela/linha, vale o padrão. */
export async function getObrigatorios(): Promise<string[]> {
  const { data } = await serviceClient().from("quadro_config").select("obrigatorios").eq("id", 1).maybeSingle();
  return Array.isArray(data?.obrigatorios) ? (data!.obrigatorios as string[]) : OBRIGATORIOS_PADRAO;
}
