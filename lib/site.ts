/** Dados fixos do site usados em meta tags, Open Graph e Schema. */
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

/** Imagem para WhatsApp/redes: usa o JPG irmão do WebP (WebP não é aceito em todo lugar). */
export const ogImageFor = (url: string | null | undefined) =>
  !url ? OG_IMAGE : /^\/media\/|^https:\/\/media\.aquilaoliveira\.com\/|\/storage\/v1\/object\/public\//.test(url) ? url.replace(/\.webp$/, ".jpg") : url;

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
