import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import Foot from "@/components/v2/Foot";
import { FORMACAO, TRAJ } from "@/lib/content";
import { getPublished } from "@/lib/projects";
import { OG_IMAGE, personSchema } from "@/lib/site";
import T from "@/lib/texts.json";
import { setPhotos } from "@/lib/v2";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Sobre",
  description: T.aboutTxt,
  alternates: { canonical: "/sobre" },
  openGraph: { url: "/sobre", title: "Sobre — Áquila Oliveira", images: [{ url: OG_IMAGE, width: 1200, height: 630 }] },
};

export default async function Sobre() {
  const photos = setPhotos(await getPublished());
  return (
    <main className="v2-page">
      <JsonLd data={{ "@context": "https://schema.org", ...personSchema }} />
      <section className="v2-works-head">
        <h1 className="v2-giant">Sobre</h1>
        <p className="v2-mono v2-dim">{T.r1} · {T.r2} · {T.r3}</p>
      </section>

      <section className="v2-about">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="v2-about-img" src="/media/images/retrato.webp" alt="Retrato de Áquila Oliveira" loading="eager" />
        <div className="v2-about-col">
          <p className="v2-lede">{T.aboutTxt}</p>
          <p>{T.aboutP1}</p>
          <p>{T.aboutP2}</p>
          <p>{T.aboutP3}</p>
        </div>
      </section>

      <section className="v2-section">
        <h2 className="v2-statement-xl">PRÁTICA</h2>
        <div className="v2-practice">
          {([1, 2, 3] as const).map(n => (
            <div key={n} className="v2-practice-col">
              <span className="v2-mono v2-acc">0{n}</span>
              <h3>{T[`v${n}t`]}</h3>
              <p className="v2-dim">{T[`v${n}p`]}</p>
              <ul className="v2-chips">{[T[`v${n}a`], T[`v${n}b`], T[`v${n}c`]].map(x => <li key={x} className="v2-chip">{x}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="v2-section">
        <h2 className="v2-statement-xl">TRAJETÓRIA</h2>
        <ul className="v2-traj">
          {TRAJ.map(x => <li key={x.y}><span className="v2-mono v2-acc">{x.y}</span><p>{x.pt}</p></li>)}
        </ul>
        <div className="v2-form">
          <span className="v2-mono v2-dim">Formação</span>
          <p>{FORMACAO}</p>
        </div>
      </section>

      <Foot imgs={photos.map(p => p.img)} />
    </main>
  );
}
