import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import Foot from "@/components/v2/Foot";
import { CATS, METRICS, SUBS, vimeoId, youtubeId } from "@/lib/content";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { getPublished } from "@/lib/projects";
import { ogImageFor, personSchema, SITE_URL } from "@/lib/site";
import type { Project } from "@/lib/types";
import { fmtViews, setPhotos } from "@/lib/v2";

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
  const clip = p.clip_webm_url || p.clip_mp4_url;
  const views = fmtViews(p.results?.views);
  const metrics = METRICS.filter(([k]) => typeof p.results?.[k as keyof typeof p.results] === "number");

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
          { "@type": "ListItem", position: 2, name: "Trabalhos", item: `${SITE_URL}/trabalhos` },
          { "@type": "ListItem", position: 3, name: p.title, item: `${SITE_URL}/projeto/${p.slug}` }] },
        personSchema,
      ] }} />
      <section className="v2-works-head v2-p-head">
        <Link href="/trabalhos" className="v2-mono v2-dim v2-back">← Trabalhos</Link>
        <p className="v2-mono"><span className="v2-acc">{p.number}</span> · {p.category ? CATS[p.category] : ""}</p>
        <h1 className="v2-p-title">{p.title}</h1>
      </section>

      <section className="v2-p-hero">
        <div className="v2-media">
          {p.cover_url && (
            <Image src={p.cover_url} alt={clip ? "" : (p.title ?? "")} fill preload sizes="100vw"
              unoptimized={!p.cover_url.startsWith("/media/")} />
          )}
          {clip && (
            <video muted loop playsInline autoPlay preload="metadata">
              {p.clip_mp4_url && <source src={p.clip_mp4_url} type="video/mp4" />}
              {p.clip_webm_url && <source src={p.clip_webm_url} type="video/webm" />}
            </video>
          )}
          {views && <span className="v2-views v2-mono">▶ {views} views</span>}
        </div>
      </section>

      <section className="v2-ficha">
        <div><span className="v2-mono v2-dim">Cliente</span><p>{p.client || "—"}</p></div>
        <div><span className="v2-mono v2-dim">Grupo</span><p>{p.subgroup ? SUBS[p.subgroup] : "—"}</p></div>
        <div><span className="v2-mono v2-dim">Função</span><p>{p.role || "—"}</p></div>
        <div><span className="v2-mono v2-dim">Ano</span><p>{p.year || "—"}</p></div>
      </section>

      <section className="v2-p-body">
        <p className="v2-p-desc">{p.description || p.role}</p>
        {embed && <div className="v2-embed"><iframe src={embed} title={p.title ?? ""} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen loading="lazy" /></div>}
        {hosted && <div className="v2-embed"><video src={hosted} controls playsInline preload="none" poster={p.cover_url ?? undefined} /></div>}
        {p.stills.length > 0 && (
          <div className="v2-stills">{p.stills.map((s, idx) => (
            <Image key={s} src={s} alt={`${p.title} — imagem`} width={1280} height={720}
              sizes={idx === 0 && p.stills.length % 2 === 1 ? "100vw" : "(max-width: 820px) 100vw, 50vw"}
              unoptimized={!s.startsWith("/media/")} style={{ height: "auto" }} />
          ))}</div>
        )}
        {!embed && !hosted && p.stills.length === 0 && <p className="v2-mono v2-dim">Vídeo e imagens em breve.</p>}
      </section>

      {metrics.length > 0 && (
        <section className="v2-section v2-numbers" aria-label="Resultados">
          <p className="v2-mono v2-dim">Resultados</p>
          <div className="v2-num-grid">
            {metrics.map(([k, label]) => {
              const v = p.results[k as keyof typeof p.results] as number;
              return <div key={k} className="v2-num"><strong data-count={v}>{v.toLocaleString("pt-BR")}</strong><span className="v2-mono v2-dim">{label}</span></div>;
            })}
          </div>
          {p.results.fonte && <p className="v2-mono v2-dim">Fonte: {p.results.fonte}</p>}
        </section>
      )}

      <Link className="v2-next" href={`/projeto/${next.slug}`}>
        <span className="v2-mono v2-dim">Próximo projeto · {next.number}</span>
        <span className="v2-p-title">{next.title} →</span>
      </Link>

      <Foot imgs={setPhotos(all).map(x => x.img)} />
    </main>
  );
}
