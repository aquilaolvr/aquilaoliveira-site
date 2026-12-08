import { notFound } from "next/navigation";
import ProjetoView, { describe } from "@/components/v2/ProjetoView";
import type { Metadata } from "next";
import { getPublished } from "@/lib/projects";
import { ogImageFor } from "@/lib/site";

export const revalidate = 60;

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
  return <ProjetoView p={all[i]} next={all[(i + 1) % all.length]} all={all} />;
}
