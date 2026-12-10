"use client";
import { browserClient } from "./supabase/browser";

/** Destino preparado pelo servidor (lib/storage.ts → prepararEnvio). */
export type Envio = { path: string; putUrl?: string; token?: string };

/** Sobe o arquivo direto do navegador: link assinado do R2 ou, sem R2, token de uso único do Supabase. */
export async function enviarArquivo(e: Envio, blob: Blob, contentType: string): Promise<void> {
  if (e.putUrl) {
    const r = await fetch(e.putUrl, {
      method: "PUT", body: blob,
      headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" },
    }).catch(() => null);
    if (!r?.ok) throw new Error(`Não consegui enviar o arquivo${r ? ` (${r.status})` : " (bloqueado pelo navegador — confira o CORS do R2)"}.`);
    return;
  }
  if (!e.token) throw new Error("Envio sem destino.");
  const { error } = await browserClient().storage.from("media").uploadToSignedUrl(e.path, e.token, blob, { contentType });
  if (error) throw new Error(`Não consegui enviar o arquivo: ${error.message}`);
}
