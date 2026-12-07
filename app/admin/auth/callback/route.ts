import { NextResponse } from "next/server";
import { sessionClient } from "@/lib/supabase/server";

/** Volta do e-mail de recuperação de senha: troca o código por uma sessão. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next")?.startsWith("/admin") ? url.searchParams.get("next")! : "/admin";
  if (code) {
    const { error } = await (await sessionClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, req.url));
  }
  return NextResponse.redirect(new URL("/admin/login?erro=link", req.url));
}
