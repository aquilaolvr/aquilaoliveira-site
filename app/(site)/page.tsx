import Link from "next/link";
import LogoWall from "@/components/v2/LogoWall";
import { getLogos } from "@/lib/marcas";
import JsonLd from "@/components/JsonLd";
import FeaturedWarp from "@/components/v2/FeaturedWarp";
import Hero from "@/components/v2/Hero";
import PhotoWall from "@/components/v2/PhotoWall";
import Foot from "@/components/v2/Foot";
import T from "@/lib/texts.json";
import { HIGHLIGHTS, MAIN_REEL, fmtViews, homeProjects, setPhotos } from "@/lib/v2";
import ZeroList from "@/components/v2/ZeroList";
import { getPublished } from "@/lib/projects";
import seed from "@/lib/seed-projects.json";
import { personSchema, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 60;

export default async function Home() {
  const all = await getPublished();
  // Página inicial: sem Hiperideal/Salesiano e na ordem de lib/v2.ts → HOME_ORDER
  const home = homeProjects(all);
  const featured = home.filter(p => p.featured);
  const hClip = (p: typeof all[number]) => p.clip_mp4_url ?? p.clip_webm_url ?? undefined;
  const vClip = (p: typeof all[number]) => p.clip_v_mp4_url ?? p.clip_v_webm_url ?? undefined;
  const withClip = home.filter(p => hClip(p) || vClip(p));
  const photos = setPhotos(all);
  const logos = await getLogos();
  // clientes do currículo inteiro (inclui trabalhos ainda em rascunho, que são públicos no portfólio em PDF)
  const clients = Array.from(new Set((seed as { client: string | null }[]).map(p => p.client).filter(Boolean) as string[])).slice(0, 24);

  return (
    <main className="v2-page">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        personSchema,
        { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: SITE_NAME, inLanguage: "pt-BR", publisher: { "@id": `${SITE_URL}/#aquila` } },
      ] }} />
      {/* Abertura: vídeo principal dos melhores trabalhos (ou os clipes atuais em sequência) */}
      <Hero clips={MAIN_REEL.ready
        ? [{ src: MAIN_REEL.src, poster: MAIN_REEL.poster }]
        : withClip.filter(p => hClip(p) && p.orientation !== "v").map(p => ({ src: hClip(p)!, poster: p.cover_url ?? undefined, label: p.title ?? "" }))}
        vclips={MAIN_REEL.ready ? [] : withClip.filter(p => vClip(p)).map(p => ({ src: vClip(p)!, label: p.title ?? "" }))} />

      {/* Em seguida: fotos no set, cada uma ligada ao trabalho dela */}
      <PhotoWall photos={photos} />

      {/* Destaques: anel com os vídeos atuais, sobre fundo claro */}
      <section className="v2-section v2-light">
        <h2 className="v2-statement-xl">FAÇO ARTISTAS, MARCAS E FESTIVAIS SEREM VISTOS.</h2>
        <FeaturedWarp items={withClip.map(p => ({
          slug: p.slug, title: p.title ?? "", client: p.client ?? "", role: p.role ?? "", year: p.year ?? "",
          cover: p.cover_url ?? "",
          // cartões em pé: prévia vertical quando existe (sem cortar), senão a horizontal
          video: p.clip_v_mp4_url ?? p.clip_v_webm_url ?? p.clip_mp4_url ?? p.clip_webm_url ?? undefined,
        }))} />
      </section>

      {/* Projetos no estilo da ZERO: card de largura total com o vídeo tocando (em pé no celular quando há prévia vertical) */}
      <section className="v2-section">
        <h2 className="v2-statement-xl">CADA PROJETO, UMA HISTÓRIA.</h2>
        <ZeroList items={featured.filter(p => p.cover_url).map(p => ({
          slug: p.slug, title: p.title ?? "", client: p.client ?? "",
          line: (p.role ?? p.title ?? "").split("·")[0].trim(),
          cover: p.cover_url!, video: hClip(p), vvideo: vClip(p), vertical: p.orientation === "v",
          stills: p.stills, views: fmtViews(p.results?.views),
        }))} />
      </section>

      <div className="v2-center v2-cta">
        <Link href="/trabalhos" className="v2-pill v2-pill-big">Ver todos os trabalhos →</Link>
      </div>

      {/* Sobre (resumo; texto completo em /sobre) */}
      <section id="sobre" className="v2-section v2-about-teaser">
        <p className="v2-mono v2-dim">Sobre</p>
        <p className="v2-lede">{T.aboutTxt}</p>
        <Link href="/sobre" className="v2-pill">Conhecer a trajetória →</Link>
      </section>

      {/* Números (lib/v2.ts → HIGHLIGHTS) */}
      <section className="v2-section v2-numbers" aria-label="Números">
        <div className="v2-num-grid">
          {HIGHLIGHTS.map(h => (
            <div key={h.rotulo} className="v2-num">
              <strong>{h.valor}</strong>
              <span className="v2-mono v2-dim">{h.rotulo}</span>
            </div>
          ))}
        </div>
        <p className="v2-mono v2-dim">{all.length} trabalhos no site · {new Set(all.map(p => p.client)).size} clientes · views atualizadas pelo YouTube</p>
      </section>

      {/* Clientes */}
      <section className="v2-section v2-clients">
        <p className="v2-mono v2-dim">Com quem já trabalhei</p>
        {logos.length > 0 ? <LogoWall logos={logos} /> : <ul>{clients.map(c => <li key={c}>{c}</li>)}</ul>}
      </section>

      <Foot imgs={photos.map(p => p.img)} />
    </main>
  );
}
