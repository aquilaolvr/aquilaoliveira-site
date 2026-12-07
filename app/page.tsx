import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import Shell from "@/components/v2/Shell";
import FeaturedWarp from "@/components/v2/FeaturedWarp";
import Hero from "@/components/v2/Hero";
import PhotoWall from "@/components/v2/PhotoWall";
import FootPhotos from "@/components/v2/FootPhotos";
import { HIGHLIGHTS, MAIN_REEL, fmtViews, setPhotos } from "@/lib/v2";
import ZeroList from "@/components/v2/ZeroList";
import { getPublished } from "@/lib/projects";
import seed from "@/lib/seed-projects.json";
import { CAT_EMOJI } from "@/lib/tags";
import { personSchema, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 60;

export default async function Home() {
  const all = await getPublished();
  const featured = all.filter(p => p.featured);
  const withClip = all.filter(p => p.clip_mp4_url || p.clip_webm_url);
  const photos = setPhotos(all);
  // clientes do currículo inteiro (inclui trabalhos ainda em rascunho, que são públicos no portfólio em PDF)
  const clients = Array.from(new Set((seed as { client: string | null }[]).map(p => p.client).filter(Boolean) as string[])).slice(0, 24);

  return (
    <Shell>
    <main className="v2-page">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        personSchema,
        { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: SITE_URL, name: SITE_NAME, inLanguage: "pt-BR", publisher: { "@id": `${SITE_URL}/#aquila` } },
      ] }} />
      {/* Abertura: vídeo principal dos melhores trabalhos (ou os clipes atuais em sequência) */}
      <Hero clips={MAIN_REEL.ready
        ? [{ src: MAIN_REEL.src, poster: MAIN_REEL.poster }]
        : withClip.map(p => ({ src: (p.clip_mp4_url ?? p.clip_webm_url)!, poster: p.cover_url ?? undefined, label: p.title ?? "" }))} />

      {/* Em seguida: fotos no set, cada uma ligada ao trabalho dela */}
      <PhotoWall photos={photos} />

      {/* Destaques: anel com os vídeos atuais, sobre fundo claro */}
      <section className="v2-section v2-light">
        <h2 className="v2-statement-xl">FAÇO ARTISTAS, MARCAS E FESTIVAIS SEREM VISTOS.</h2>
        <FeaturedWarp items={withClip.map(p => ({
          slug: p.slug, title: p.title ?? "", client: p.client ?? "", role: p.role ?? "", year: p.year ?? "",
          cover: p.cover_url ?? "", video: p.clip_webm_url ?? p.clip_mp4_url ?? undefined,
          emoji: CAT_EMOJI[p.category ?? ""] ?? "🎞️",
        }))} />
      </section>

      {/* Projetos no estilo da ZERO: emoji + card de largura total com o vídeo tocando */}
      <section className="v2-section">
        <h2 className="v2-statement-xl">CADA PROJETO, UMA HISTÓRIA.</h2>
        <ZeroList items={featured.filter(p => p.cover_url).map(p => ({
          slug: p.slug, title: p.title ?? "", client: p.client ?? "",
          line: (p.role ?? p.title ?? "").split("·")[0].trim(),
          cover: p.cover_url!, video: p.clip_mp4_url ?? p.clip_webm_url ?? undefined, stills: p.stills, views: fmtViews(p.results?.views),
          emoji: CAT_EMOJI[p.category ?? ""] ?? "🎞️",
        }))} />
      </section>

      <div className="v2-center v2-cta">
        <Link href="/trabalhos" className="v2-pill v2-pill-big">Ver todos os trabalhos →</Link>
      </div>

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
        <ul>{clients.map(c => <li key={c}>{c}</li>)}</ul>
      </section>

      {/* Contato */}
      <footer id="contato" className="v2-foot">
        <FootPhotos imgs={photos.map(p => p.img)} />
        <p className="v2-mono v2-dim">Vamos fazer algo juntos?</p>
        <a className="v2-giant v2-mail" href="mailto:contato@aquilaoliveira.com">contato@aquilaoliveira.com</a>
        <div className="v2-foot-row v2-mono">
          <span>© {new Date().getFullYear()} Áquila Oliveira · Salvador, BA</span>
          <span className="v2-links">
            <a href="https://www.instagram.com/aquilaolvr/" target="_blank" rel="noopener">Instagram</a>
            <a href="https://www.youtube.com/@aquilaolvr" target="_blank" rel="noopener">YouTube</a>
            <a href="http://behance.net/aquilaolvr" target="_blank" rel="noopener">Behance</a>
            <a href="https://www.linkedin.com/in/%C3%A1quila-oliveira-b5578518a/" target="_blank" rel="noopener">LinkedIn</a>
          </span>
        </div>
      </footer>
    </main>
    </Shell>
  );
}
