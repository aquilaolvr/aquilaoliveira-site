import Link from "next/link";
import FeaturedWarp from "@/components/v2/FeaturedWarp";
import Tile from "@/components/v2/Tile";
import { getPublished } from "@/lib/projects";
import { CAT_EMOJI } from "@/lib/tags";

export const revalidate = 60;

export default async function HomeV2() {
  const all = await getPublished();
  const featured = all.filter(p => p.featured).slice(0, 6);
  const strip = all.filter(p => p.cover_url).slice(0, 14);
  const results = all.filter(p => p.clip_mp4_url && !featured.slice(0, 3).includes(p)).slice(0, 3);
  const pool = results.length >= 3 ? results : all.filter(p => !featured.includes(p)).slice(0, 3);
  const clients = Array.from(new Set(all.map(p => p.client).filter(Boolean) as string[])).slice(0, 24);

  return (
    <main className="v2-page">
      {/* Abertura: marca gigante, como uma placa */}
      <section className="v2-hero">
        <h1 className="v2-wordmark" aria-label="Áquila">
          <span className="v2-orb" aria-hidden />
          <span>ÁQUILA</span>
        </h1>
        <div className="v2-strip" aria-hidden>
          <div className="v2-strip-track">
            {[...strip, ...strip].map((p, i) => (
              <img key={i} src={p.cover_url!} alt="" loading={i < 6 ? "eager" : "lazy"} decoding="async" />
            ))}
          </div>
        </div>
      </section>

      {/* Reel */}
      <section className="v2-reel">
        <div className="v2-reel-frame">
          <video autoPlay muted loop playsInline poster="/media/images/head.webp" preload="metadata">
            <source src="/media/video/afropunk-brasil.mp4" type="video/mp4" />
          </video>
          <div className="v2-over">
            <span className="v2-mono">Reel 2014 — 2026</span>
            <strong>Direção, edição e cobertura em tempo real.</strong>
          </div>
        </div>
      </section>

      {/* Destaques */}
      <section className="v2-section">
        <h2 className="v2-statement-xl">FAÇO ARTISTAS, MARCAS E FESTIVAIS SEREM VISTOS.</h2>
        <FeaturedWarp items={featured.filter(p => p.cover_url).map(p => ({
          slug: p.slug, title: p.title ?? "", client: p.client ?? "", role: p.role ?? "", year: p.year ?? "",
          cover: p.cover_url!, emoji: CAT_EMOJI[p.category ?? ""] ?? "🎞️",
        }))} />
      </section>

      {/* Segunda leva */}
      <section className="v2-section">
        <h2 className="v2-statement-xl">TRABALHO QUE FUNCIONA.</h2>
        <div className="v2-row3">
          {pool.map(p => <Tile key={p.slug} p={p} size="s" />)}
        </div>
        <div className="v2-center">
          <Link href="/v2/trabalhos" className="v2-pill v2-pill-big">Ver todas as {all.length} obras →</Link>
        </div>
      </section>

      {/* Clientes */}
      <section className="v2-section v2-clients">
        <p className="v2-mono v2-dim">Com quem já trabalhei</p>
        <ul>{clients.map(c => <li key={c}>{c}</li>)}</ul>
      </section>

      {/* Contato */}
      <footer id="contato" className="v2-foot">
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
  );
}
