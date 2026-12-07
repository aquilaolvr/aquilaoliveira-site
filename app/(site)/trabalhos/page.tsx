import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import Foot from "@/components/v2/Foot";
import Gallery from "@/components/v2/Gallery";
import { getPublished } from "@/lib/projects";
import { setPhotos } from "@/lib/v2";
import { OG_IMAGE, SITE_URL } from "@/lib/site";
import { MAIN_FILTERS, MORE_FILTERS, TAGS, tagsOf } from "@/lib/tags";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Trabalhos",
  description: "Videoclipes, televisão, aftermovies, cobertura em tempo real, publicidade, documentários e comunicação política dirigidos por Áquila Oliveira.",
  alternates: { canonical: "/trabalhos" },
  openGraph: { url: "/trabalhos", title: "Trabalhos — Áquila Oliveira", images: [{ url: OG_IMAGE, width: 1200, height: 630 }] },
};

export default async function Trabalhos() {
  const projects = await getPublished();
  const items = projects.map(p => ({ p, tags: tagsOf(p) }));
  const used = new Set(items.flatMap(i => i.tags));
  const tags = TAGS.filter(t => used.has(t.key)).map(({ key, label }) => ({ key, label }));

  return (
    <main className="v2-page">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Trabalhos — Áquila Oliveira", url: `${SITE_URL}/trabalhos`,
        mainEntity: { "@type": "ItemList", numberOfItems: projects.length,
          itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/projeto/${p.slug}`, name: p.title })) } }} />
      <section className="v2-works-head">
        <h1 className="v2-giant">Trabalhos</h1>
        <p className="v2-mono v2-dim">Acervo 2014 — 2026 · {projects.length} obras · Salvador, BA</p>
      </section>
      <Gallery items={items} main={MAIN_FILTERS} more={MORE_FILTERS} tags={tags} />
      <Foot imgs={setPhotos(projects).map(p => p.img)} />
    </main>
  );
}
