import type { Metadata } from "next";
import Card from "@/components/Card";
import JsonLd from "@/components/JsonLd";
import { OG_IMAGE, SITE_URL } from "@/lib/site";
import Footer from "@/components/Footer";
import WorksGrid from "@/components/WorksGrid";
import { CATS } from "@/lib/content";
import { getPublished } from "@/lib/projects";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Trabalhos",
  description: "Videoclipes, televisão, aftermovies, cobertura em tempo real, publicidade, documentários e comunicação política dirigidos por Áquila Oliveira.",
  alternates: { canonical: "/trabalhos" },
  openGraph: { url: "/trabalhos", title: "Trabalhos — Áquila Oliveira", images: [{ url: OG_IMAGE, width: 1200, height: 630 }] },
};

export default async function Trabalhos() {
  const projects = await getPublished();
  return (
    <main>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Trabalhos — Áquila Oliveira", url: `${SITE_URL}/trabalhos`,
        mainEntity: { "@type": "ItemList", numberOfItems: projects.length,
          itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/projeto/${p.slug}`, name: p.title })) } }} />
      <section className="works-top">
        <h1 className="rv">Trabalhos</h1>
        <p className="stats cap mute rv">{projects.length} obras · 4 frentes · 2014 — 2026</p>
        <WorksGrid projects={projects} cats={CATS}>{projects.map(p => <Card key={p.slug} p={p} />)}</WorksGrid>
      </section>
      <Footer />
    </main>
  );
}
