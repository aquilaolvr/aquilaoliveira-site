import { NextResponse, type NextRequest } from "next/server";
import { validarEvento } from "@/lib/analytics";
import { hasServiceRole } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";

const BOT_RE = /bot|crawl|spider|slurp|lighthouse|headless|bingpreview|facebookexternalhit|whatsapp/i;
const MAX_BODY = 4096;
const MAX_BATCH = 10;

/**
 * Coleta leve de eventos de audiência própria do site (sem cookies).
 * Recebe via navigator.sendBeacon ou fetch keepalive e grava em public.site_events.
 */
export async function POST(req: NextRequest) {
  if (!hasServiceRole) return new NextResponse(null, { status: 204 });

  const ua = req.headers.get("user-agent") ?? "";
  if (BOT_RE.test(ua)) return new NextResponse(null, { status: 204 });

  // Aceita apenas chamadas da mesma origem do site.
  const host = req.headers.get("host")?.toLowerCase();
  const origin = req.headers.get("origin");
  if (origin && host) {
    try {
      if (new URL(origin).host.toLowerCase() !== host) return new NextResponse(null, { status: 403 });
    } catch {
      return new NextResponse(null, { status: 403 });
    }
  }

  let text = "";
  try {
    text = await req.text();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  if (!text || text.length > MAX_BODY) return new NextResponse(null, { status: 204 });

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const list = Array.isArray(parsed) ? parsed.slice(0, MAX_BATCH) : [parsed];
  const siteHost = host?.split(":")[0];
  const rows = list.map(item => validarEvento(item, siteHost)).filter((x): x is NonNullable<typeof x> => x !== null);
  if (!rows.length) return new NextResponse(null, { status: 204 });

  const { error } = await serviceClient().from("site_events").insert(rows);
  // Se a migration 0028 ainda não rodou (tabela ausente), ignora sem erro para não sujar o console do visitante.
  if (error && error.code !== "42P01" && error.code !== "PGRST205") {
    console.error("[api/track] erro ao gravar:", error.message);
  }
  return new NextResponse(null, { status: 204 });
}
