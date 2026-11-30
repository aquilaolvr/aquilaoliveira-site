import type { Dict } from "@/data/textos";

/** Itens do menu: a mesma lista no cabeçalho e no menu mobile. */
export const NAV: { href: string; key: keyof Dict; match?: string }[] = [
  { href: "/trabalhos/", key: "works", match: "/trabalhos" },
  { href: "/#sobre", key: "about" },
  { href: "/#contato", key: "contact" },
];
