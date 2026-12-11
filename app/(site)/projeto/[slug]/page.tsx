import { ArrowRight } from "@/components/v2/Icon";
import Link from "next/link";
import { notFound } from "next/navigation";
import Foot from "@/components/v2/Foot";
import { getFotosLivres } from "@/lib/fotos";
import FaixaMarcas from "@/components/v2/FaixaMarcas";
import ProjectBody, { embedOf } from "@/components/v2/ProjectBody";
import { getCategorias } from "@/lib/categorias";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { getPublished } from "@/lib/projects";
import { ogImageFor, personSchema, SITE_URL } from "@/lib/site";
import type { Project } from "@/lib/types";
import { setPhotos } from "@/lib/v2";
import { TrackProjectView } from "@/components/TrackPage";

export const revalidate = 60;

const describe = (p: Project) =>
  p.description || [p.role, p.client, p.year].filter(Boolean).join(" · ") + ". Projeto de Áquila Oliveira, diretor audiovisual em Salvador.";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = (await getPublished()).find(x => x.slug === slug);
  if (!p) return { title: "Projeto não encontrado", robots: { index: false } };
  const image = ogImageFor(p.cover_url);
  return {
    title: p.title ?? "Projeto",
    description: describe(p),
    alternates: { canonical: `/projeto/${p.slug}` },
    openGraph: { type: "article", url: `/projeto/${p.slug}`, title: `${p.title} — Áquila Oliveira`, description: describe(p), images: [{ url: image }] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export async function generateStaticParams() {
  return (await getPublished()).map(p => ({ slug: p.slug }));
}

export default async function Projeto({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const all = await getPublished();
  const i = all.findIndex(x => x.slug === slug);
  if (i < 0) notFound();
  const p = all[i], next = all[(i + 1) % all.length];
  const { embed } = embedOf(p);

  return (
    <main className="v2-page">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "CreativeWork", "@id": `${SITE_URL}/projeto/${p.slug}#obra`, name: p.title, description: describe(p),
          url: `${SITE_URL}/projeto/${p.slug}`, image: new URL(ogImageFor(p.cover_url), SITE_URL).toString(),
          creator: { "@id": personSchema["@id"] }, ...(p.client ? { sourceOrganization: { "@type": "Organization", name: p.client } } : {}),
          ...(p.year && /\d{4}/.test(p.year) ? { dateCreated: p.year.match(/\d{4}/)![0] } : {}),
          ...(p.video_url ? { video: { "@type": "VideoObject", name: p.title, embedUrl: embed ?? p.video_url, thumbnailUrl: new URL(ogImageFor(p.cover_url), SITE_URL).toString(), description: describe(p) } } : {}),
          inLanguage: "pt-BR" },
        { "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Projetos", item: `${SITE_URL}/projetos` },
          { "@type": "ListItem", position: 3, name: p.title, item: `${SITE_URL}/projeto/${p.slug}` }] },
        personSchema,
      ] }} />
      <TrackProjectView slug={p.slug} categoria={p.category ?? undefined} cliente={p.client ?? undefined} />
      <ProjectBody p={p} cats={await getCategorias()} />

      <Link className="v2-next" href={`/projeto/${next.slug}`} data-track-proj={next.slug} data-track-orig="proximo">
        <span className="v2-mono v2-dim">Próximo projeto · {next.number}</span>
        <span className="v2-p-title v2-ico">{next.title} <ArrowRight aria-hidden /></span>
      </Link>

      <FaixaMarcas />
      <Foot imgs={setPhotos(all, await getFotosLivres()).map(x => x.img)} />
    </main>
  );
}
