import { OBRIGATORIOS_PADRAO } from "./quadro";
import { serviceClient } from "./supabase/server";

/** Configuração do quadro: obrigatórios e colunas extras. Sem a tabela/linha, vale o padrão. */
export async function getQuadroConfig(): Promise<{ obrigatorios: string[]; extras: string[] }> {
  let { data, error } = await serviceClient().from("quadro_config").select("obrigatorios, extras").eq("id", 1).maybeSingle();
  if (error) ({ data } = await serviceClient().from("quadro_config").select("obrigatorios").eq("id", 1).maybeSingle() as never);   // antes da 0026
  const d = (data ?? {}) as { obrigatorios?: unknown; extras?: unknown };
  return {
    obrigatorios: Array.isArray(d.obrigatorios) ? (d.obrigatorios as string[]) : OBRIGATORIOS_PADRAO,
    extras: Array.isArray(d.extras) ? (d.extras as string[]) : [],
  };
}

export async function getObrigatorios(): Promise<string[]> {
  return (await getQuadroConfig()).obrigatorios;
}
