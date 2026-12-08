import type { FichaItem } from "./types";

/** O que o projeto precisa ter para ser publicado (título, capa e link final). */
export function missingForPublish(p: { title?: string | null; cover_url?: string | null; video_url?: string | null }): string[] {
  const out: string[] = [];
  if (!p.title?.trim()) out.push("Título");
  if (!p.cover_url) out.push("Capa (a thumb ainda não foi gerada)");
  if (!p.video_url?.trim()) out.push("Link final do vídeo");
  return out;
}

/** Texto da página → parágrafos simples (linha em branco separa; quebras simples viram espaço). */
export function paragraphs(text: string | null | undefined): string[] {
  return (text ?? "").split(/\n\s*\n/).map(x => x.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
}

/** Ficha técnica vinda do formulário (JSON) → lista limpa; ignora o que não for par texto/texto. */
export function parseFicha(raw: unknown): FichaItem[] {
  try {
    const arr = JSON.parse(String(raw ?? "[]"));
    if (!Array.isArray(arr)) return [];
    return arr.map(i => ({ label: String(i?.label ?? "").trim().slice(0, 60), value: String(i?.value ?? "").trim().slice(0, 200) }))
      .filter(i => i.label && i.value).slice(0, 40);
  } catch { return []; }
}
