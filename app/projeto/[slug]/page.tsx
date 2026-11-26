import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Thumb from "@/components/Thumb";
import { CATS, METRICS, SUBS, vimeoId, youtubeId } from "@/lib/content";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { getPublished } from "@/lib/projects";
import { ogImageFor, personSchema, SITE_URL } from "@/lib/site";
import type { Project } from "@/lib/types";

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
  const yt = youtubeId(p.video_url), vm = vimeoId(p.video_url);
  const embed = yt ? `https://www.youtube.com/embed/${yt}?rel=0` : vm ? `https://player.vimeo.com/video/${vm}` : null;
  const hosted = !embed && p.video_url && /\.(mp4|webm|mov)(\?|$)/i.test(p.video_url) ? p.video_url : null;
  const metrics = METRICS.filter(([k]) => typeof p.results?.[k as keyof typeof p.results] === "number");

  return (
    <main>
      {p.cover_url && <link rel="preload" as="image" href={p.cover_url} fetchPriority="high" />}
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "CreativeWork", "@id": `${SITE_URL}/projeto/${p.slug}#obra`, name: p.title, description: describe(p),
          url: `${SITE_URL}/projeto/${p.slug}`, image: new URL(ogImageFor(p.cover_url), SITE_URL).toString(),
          creator: { "@id": personSchema["@id"] }, ...(p.client ? { sourceOrganization: { "@type": "Organization", name: p.client } } : {}),
          ...(p.year && /\d{4}/.test(p.year) ? { dateCreated: p.year.match(/\d{4}/)![0] } : {}),
          ...(p.video_url ? { video: { "@type": "VideoObject", name: p.title, embedUrl: embed ?? p.video_url, thumbnailUrl: new URL(ogImageFor(p.cover_url), SITE_URL).toString(), description: describe(p) } } : {}),
          inLanguage: "pt-BR" },
        { "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Trabalhos", item: `${SITE_URL}/trabalhos` },
          { "@type": "ListItem", position: 3, name: p.title, item: `${SITE_URL}/projeto/${p.slug}` }] },
        personSchema,
      ] }} />
      <section className="p-head"><span className="cap rv">{p.number} · {p.category ? CATS[p.category] : ""}</span><h1 className="rv">{p.title}</h1></section>
      <section className="p-hero"><Thumb p={p} autoPlay priority /></section>
      <section className="ficha">
        <div className="rv"><span className="cap mute">Cliente</span><p>{p.client}</p></div>
        <div className="rv"><span className="cap mute">Grupo</span><p>{p.subgroup ? SUBS[p.subgroup] : "—"}</p></div>
        <div className="rv"><span className="cap mute">Função</span><p>{p.role}</p></div>
        <div className="rv"><span className="cap mute">Ano</span><p>{p.year || "—"}</p></div>
      </section>
      {metrics.length > 0 && (
        <section className="results">
          <span className="cap rv">Resultados</span>
          <div className="res-grid">
            {metrics.map(([k, label]) => {
              const v = p.results[k as keyof typeof p.results] as number;
              return <div key={k} className="res rv"><b data-count={v}>{v.toLocaleString("pt-BR")}</b><span className="cap mute">{label}</span></div>;
            })}
          </div>
          {p.results.fonte && <p className="cap mute res-src rv">Fonte: {p.results.fonte}</p>}
        </section>
      )}
      <section className="p-body">
        <p className="lead rv">{p.description || p.role}</p>
        {embed && <div className="video rv"><iframe src={embed} title={p.title ?? ""} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="lazy" /></div>}
        {hosted && <div className="video rv"><video src={hosted} controls playsInline poster={p.cover_url ?? undefined} /></div>}
        {p.stills.length > 0 && (
          <div className="stills">{p.stills.map(s => <div key={s} className="ph clip im"><i className="sl on" data-bg={s} role="img" aria-label={`${p.title} — imagem`} /></div>)}</div>
        )}
        {!embed && !hosted && p.stills.length === 0 && <p className="soon cap mute rv">Vídeo e imagens em breve.</p>}
      </section>
      <Link className="next" href={`/projeto/${next.slug}`} data-hover><span className="cap mute">Próximo projeto · {next.number}</span><h2>{next.title}</h2></Link>
      <Footer />
    </main>
  );
}
