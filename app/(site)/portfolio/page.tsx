import type { Metadata } from "next";
import { PORTFOLIO as P } from "@/lib/portfolio";

export const metadata: Metadata = {
  title: "Portfólio",
  description: P.bio,
  alternates: { canonical: "/portfolio" },
  openGraph: { url: "/portfolio", title: "Portfólio — Áquila Oliveira", images: [{ url: P.sections[0].items[0].img }] },
};

export default function Portfolio() {
  return (
    <main className="v2-page v2-port">
      <header className="v2-port-cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={P.cover} alt="" fetchPriority="high" />
        <div className="v2-port-id">
          <h1>{P.name} <span aria-hidden>{P.emoji}</span></h1>
          <a href={P.instagram} target="_blank" rel="noopener" className="v2-port-handle">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/images/retrato.webp" alt="" />
            <span>{P.handle}</span>
          </a>
        </div>
      </header>

      <p className="v2-port-bio">{P.bio}</p>

      {P.sections.map(s => (
        <section key={s.title} className="v2-port-sec">
          <h2>{s.title}</h2>
          {s.text && <p className="v2-dim">{s.text}</p>}
          <div className="v2-port-grid">
            {s.items.map(it => (
              <a key={it.img} href={P.instagram} target="_blank" rel="noopener" className="v2-port-item">
                <span className="v2-port-img">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.img} alt={`${s.title} — @${P.handle}`} loading="lazy" decoding="async" width={558} height={558} />
                  {it.video && <span className="v2-live v2-mono">▶ vídeo</span>}
                </span>
                <span className="v2-port-likes">{it.likes} curtidas</span>
              </a>
            ))}
          </div>
        </section>
      ))}

      <section className="v2-port-sec">
        <h2>Insights</h2>
        <div className="v2-port-ins">
          {P.insights.map(i => <div key={i.label}><strong>{i.value}</strong><span className="v2-dim">{i.label}</span></div>)}
        </div>
      </section>

      <section id="contato" className="v2-port-sec v2-port-contact">
        <h2>Meios de contato:</h2>
        <p className="v2-dim">✉️ E-mail: <a href={`mailto:${P.contact.email}`}>{P.contact.email}</a></p>
        <p className="v2-dim">🌐 Site: <a href="/">{P.contact.site}</a></p>
      </section>
    </main>
  );
}
