import type { Metadata } from "next";
import Shell from "@/components/v2/Shell";
import { MIDIA_KIT as K } from "@/lib/midia-kit";
import T from "@/lib/texts.json";
import { HIGHLIGHTS } from "@/lib/v2";

// Link fechado: só abre para quem recebe o endereço (fora do menu, do sitemap e dos buscadores).
export const metadata: Metadata = {
  title: "Mídia kit",
  description: "Mídia kit de Áquila Oliveira, diretor criativo em Salvador.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  alternates: { canonical: null },
};

export default function MidiaKit() {
  const all = K.sections.flatMap(s => s.items);
  const top = [...all].sort((a, b) => likes(b.likes) - likes(a.likes))
    .filter((x, i, arr) => arr.findIndex(y => y.likes === x.likes) === i) // a mesma foto aparece em mais de uma seção
    .slice(0, 6);
  const carreira = HIGHLIGHTS.filter(h => h.validado).slice(0, 2);
  const numbers = [
    { v: K.insights[0].value, l: "seguidores no Instagram" },
    { v: top[0].likes, l: "curtidas no post mais visto" },
    ...carreira.map(h => ({ v: h.valor, l: h.rotulo })),
  ];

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

const likes = (s: string) => parseFloat(s.replace(",", ".")) * (/mil/.test(s) ? 1000 : 1);
