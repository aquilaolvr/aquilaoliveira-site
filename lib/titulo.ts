/** Funções puras de texto do editor (usadas no navegador e nos testes). */

export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

const MINUSCULAS = new Set(["de", "da", "do", "das", "dos", "e", "em", "na", "no", "nas", "nos", "para", "a", "o"]);

/**
 * "01-13-25-VJ-CAIXA CULTURAL-MAPPING LICEU" → "Caixa Cultural — Mapping Liceu".
 * Tira a data do começo e os códigos curtos (VJ, IDW, HC, VT…), e põe cada parte em maiúscula inicial.
 */
export function sugerirTitulo(nome: string): string {
  const s = nome.trim().replace(/^\d{1,2}-\d{1,2}-\d{2,4}[-\s]+/, "");
  const partes = s.split("-").map(x => x.trim()).filter(Boolean);
  while (partes.length > 1 && /^[A-Z0-9]{1,4}$/.test(partes[0])) partes.shift();
  const cap = (t: string) => t.toLowerCase().split(/\s+/)
    .map((w, i) => (i > 0 && MINUSCULAS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  return partes.map(cap).join(" — ");
}
