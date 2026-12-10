"use client";
import { createBrowserClient } from "@supabase/ssr";

/**
 * lembrar = false: a sessão vira cookie de sessão (some quando o navegador fecha).
 * Por padrão (lembrar = true) os cookies duram ~400 dias e são renovados a cada visita ao painel.
 */
export const browserClient = (lembrar = true) =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    lembrar ? undefined : { cookieOptions: { maxAge: undefined }, isSingleton: false });
