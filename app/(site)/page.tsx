import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import FeaturedWarp from "@/components/v2/FeaturedWarp";
import Hero from "@/components/v2/Hero";
import Foot from "@/components/v2/Foot";
import { getFotosLivres } from "@/lib/fotos";
import FaixaMarcas from "@/components/v2/FaixaMarcas";
import { CARROSSEL, FESTIVAIS, HERO_MODE, HERO_SKIP, MAIN_REEL, homeProjects, setPhotos } from "@/lib/v2";
import SectionHead from "@/components/v2/SectionHead";
import { ArrowRight } from "@/components/v2/Icon";
import { getPublished } from "@/lib/projects";
import { personSchema, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 60;

export default async function Home() {
  const all = await getPublished();
  // Página inicial: sem Hiperideal/Salesiano e na ordem de lib/v2.ts → HOME_ORDER
  const home = homeProjects(all);
  // Festivais vão só para o carrossel colorido (lib/v2.ts → CARROSSEL); a abertura fica com o resto
  const rest = home.filter(p => !FESTIVAIS.includes(p.slug));
  const hClip = (p: typeof all[number]) => p.clip_mp4_url ?? p.clip_webm_url ?? undefined;
  const vClip = (p: typeof all[number]) => p.clip_v_mp4_url ?? p.clip_v_webm_url ?? undefined;
  const withClip = rest.filter(p => hClip(p) || vClip(p));
  const photos = setPhotos(all, await getFotosLivres());

  return (
    <main className="v2-page">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        personSchema,
        { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: SITE_NAME, inLanguage: "pt-BR", publisher: { "@id": `${SITE_URL}/#aquila` } },
      ] }} />
      {/* Abertura: vídeo principal dos melhores trabalhos (ou os clipes atuais em sequência) */}
      {HERO_MODE === "preta" ? (
        <section className="v2-hero2 v2-hero-black" aria-label="Abertura">
          <h1 className="v2-wordmark v2-hero2-mark" aria-label="Áquila Oliveira">
            <span className="v2-orb" aria-hidden />
            <span>ÁQUILA</span>
          </h1>
        </section>
      ) : <Hero clips={MAIN_REEL.ready
        ? [{ src: MAIN_REEL.src, poster: MAIN_REEL.poster }]
        : withClip.filter(p => hClip(p) && p.orientation !== "v" && !HERO_SKIP.includes(p.slug)).map(p => ({ src: hClip(p)!, poster: p.cover_url ?? undefined, label: p.title ?? "" }))}
        vclips={MAIN_REEL.ready ? [] : withClip.filter(p => vClip(p) && !HERO_SKIP.includes(p.slug)).map(p => ({ src: vClip(p)!, label: p.title ?? "" }))}  center={HERO_MODE === "centro"} />}

      {/* Destaques: o anel colorido só com vídeo em movimento (animação, festival, VT com letreiro) */}
      <section className="v2-section">
        <SectionHead n="01" label="Destaques" aside="Festivais" title="Faço artistas, marcas e festivais serem vistos." />
        <FeaturedWarp items={CARROSSEL.filter(c => all.some(p => p.slug === c.slug))} />
      </section>

      {/* Duas portas: o resto do site */}
      <nav className="v2-section" aria-label="Continue">
        <ul className="v2-doors">
          <li><Link href="/projetos" className="v2-door" data-track-nav="portas" data-track-dest="/projetos"><strong>Projetos</strong><ArrowRight aria-hidden /></Link></li>
          <li><Link href="/sobre" className="v2-door" data-track-nav="portas" data-track-dest="/sobre"><strong>Sobre</strong><ArrowRight aria-hidden /></Link></li>
        </ul>
      </nav>

      <FaixaMarcas />
      <Foot imgs={photos.map(p => p.img)} />
    </main>
  );
}
