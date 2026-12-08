"use client";
/** Manda a sugestão do Claude para o editor (não salva nem publica). */
export default function UseSuggestion({ title, description }: { title?: string | null; description?: string | null }) {
  return (
    <button type="button" className="btn ghost" onClick={() => window.dispatchEvent(new CustomEvent("usar-sugestao", { detail: { title, description } }))}>Usar sugestão nos campos</button>
  );
}
