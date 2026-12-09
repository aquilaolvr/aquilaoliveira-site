import type { Metadata } from "next";
import Shell from "@/components/v2/Shell";
import LogoWall from "@/components/v2/LogoWall";
import { getMarcasSite } from "@/lib/marcas";
import { kitNumbers, MIDIA_KIT as K, topPosts } from "@/lib/midia-kit";
import T from "@/lib/texts.json";

// Link fechado: só abre para quem recebe o endereço (fora do menu, do sitemap e dos buscadores).
export const metadata: Metadata = {
  title: "Mídia kit",
  description: "Mídia kit de Áquila Oliveira, diretor criativo em Salvador.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
};

export const revalidate = 60;

export default async function MidiaKit() {
  const marcas = await getMarcasSite();
  const logos = (t: string) => marcas.filter(m => m.tipo === t && m.logo).map(m => ({ nome: m.nome, logo_url: m.logo! }));
  const top = topPosts(6);
  const numbers = kitNumbers();

  return (
    <Shell bare>
      <main className="mk">
        <header className="mk-top">
          <span>Áquila Oliveira</span>
          <span className="v2-mono">Mídia kit · {new Date().getFullYear()}</span>
        </header>

        <section className="mk-hero">
          <div>
            <h1>Áquila<br />Oliveira</h1>
            <p className="v2-mono">Diretor criativo · Salvador, BA</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={K.sections[0].items[1].img} alt="Áquila Oliveira" fetchPriority="high" />
        </section>

        <p className="mk-bio">{K.bio}</p>

        <section className="mk-row">
          <h2 className="v2-mono">Números</h2>
          <dl className="mk-nums">
            {numbers.map(n => <div key={n.l}><dt>{n.v}</dt><dd>{n.l}</dd></div>)}
          </dl>
        </section>

        <section className="mk-row">
          <h2 className="v2-mono">O que faço</h2>
          <ul className="mk-list">
            {([1, 2, 3] as const).map(n => <li key={n}><strong>{T[`v${n}t`]}</strong><span>{T[`v${n}p`]}</span></li>)}
          </ul>
        </section>

        <section className="mk-row">
          <h2 className="v2-mono">Marcas</h2>
          {logos("agencia").length > 0 && <LogoWall logos={logos("agencia")} cor />}
          {logos("marca").length > 0 && <LogoWall logos={logos("marca")} />}
          <p className="mk-names">{K.brands.join(" · ")}</p>
        </section>
        <section className="mk-row">
          <h2 className="v2-mono">Artistas</h2>
          <p className="mk-names">{K.artists.join(" · ")}</p>
        </section>

        <section className="mk-row">
          <h2 className="v2-mono">Destaques</h2>
          <div className="mk-grid">
            {top.map(it => (
              <figure key={it.img}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.img} alt="" loading="lazy" decoding="async" width={558} height={558} />
                <figcaption className="v2-mono">{it.likes} curtidas{it.video ? " · vídeo" : ""}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="mk-row mk-contact">
          <h2 className="v2-mono">Contato</h2>
          <div>
            <a className="mk-mail" href={`mailto:${K.contact.email}`}>{K.contact.email}</a>
            <p className="v2-mono">
              <a href={K.contact.whatsappUrl} target="_blank" rel="noopener">WhatsApp {K.contact.whatsapp}</a>
              <a href={K.instagram} target="_blank" rel="noopener">Instagram @{K.handle}</a>
              <a href="/">{K.contact.site}</a>
            </p>
          </div>
        </section>
      </main>
    </Shell>
  );
}

