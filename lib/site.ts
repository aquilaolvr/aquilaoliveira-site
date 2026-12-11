/** Dados fixos do site usados em meta tags, Open Graph e Schema. */
import { mediaSrc } from "./media";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://aquilaoliveira.com").replace(/\/$/, "");
export const SITE_NAME = "Áquila Oliveira";
export const SITE_DESC = "Diretor audiovisual, artista visual e gestor de operações criativas em Salvador, Bahia. Videoclipes, televisão, publicidade, cobertura de eventos e documentários desde 2014.";
export const OG_IMAGE = "/og.jpg";
export const SOCIAL = [
  "https://www.instagram.com/aquilaolvr/",
  "https://www.youtube.com/@aquilaolvr",
  "https://www.behance.net/aquilaolvr",
  "https://www.linkedin.com/in/%C3%A1quila-oliveira-b5578518a/",
];

/** O arquivo existe? 1 byte basta; a resposta fica guardada 1 dia (não refaz a cada página). */
async function existe(url: string): Promise<boolean> {
  try {
    const r = await fetch(url, { headers: { Range: "bytes=0-0" }, next: { revalidate: 86400 } });
    return r.ok;
  } catch { return false; }
}

/**
 * Imagem para WhatsApp/redes: prefere o JPG irmão do WebP (WebP não é aceito em todo lugar),
 * mas só se ele existir — capas novas do painel e vários quadros só têm o .webp; aí vai o próprio WebP.
 */
export async function ogImageFor(url: string | null | undefined): Promise<string> {
  if (!url) return OG_IMAGE;
  const src = mediaSrc(url);
  if (!/\.webp$/.test(src) || !/^https:\/\/|\/storage\/v1\/object\/public\//.test(src)) return src;
  const jpg = src.replace(/\.webp$/, ".jpg");
  return (await existe(jpg)) ? jpg : src;
}

export const personSchema = {
  "@type": "Person",
  "@id": `${SITE_URL}/#aquila`,
  name: "Áquila Oliveira",
  url: SITE_URL,
  image: `${SITE_URL}${OG_IMAGE}`,
  jobTitle: ["Diretor Audiovisual", "Artista Visual", "Gestor de Operações Criativas"],
  email: "mailto:contato@aquilaoliveira.com",
  telephone: "+55-71-98674-4015",
  address: { "@type": "PostalAddress", addressLocality: "Salvador", addressRegion: "BA", addressCountry: "BR" },
  knowsAbout: ["Direção audiovisual", "Videoclipe", "Publicidade", "Motion design", "Montagem", "Cobertura de eventos", "Documentário"],
  sameAs: SOCIAL,
};
