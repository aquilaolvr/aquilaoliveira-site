import SectionHead from "@/components/v2/SectionHead";
import { ArrowUpRight, Heart, InstagramLogo } from "@/components/v2/Icon";
import type { Metadata } from "next";
import Image from "next/image";
import LogoWall from "@/components/v2/LogoWall";
import { getMarcasSite } from "@/lib/marcas";
import JsonLd from "@/components/JsonLd";
import Foot from "@/components/v2/Foot";
import { getFotosLivres } from "@/lib/fotos";
import PhotoBand from "@/components/v2/PhotoBand";
import PhotoWall from "@/components/v2/PhotoWall";
import Slides from "@/components/v2/Slides";
import { FORMACAO, TRAJ } from "@/lib/content";
import { kitNumbers, MIDIA_KIT as K, topPosts } from "@/lib/midia-kit";
import { getPublished } from "@/lib/projects";
import { OG_IMAGE, personSchema } from "@/lib/site";
import T from "@/lib/texts.json";
import { HIGHLIGHTS, setPhotos } from "@/lib/v2";
import { canOptimize, mediaSrc } from "@/lib/media";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Sobre",
  description: T.aboutTxt,
  alternates: { canonical: "/sobre" },
  openGraph: { url: "/sobre", title: "Sobre — Áquila Oliveira", images: [{ url: OG_IMAGE, width: 1200, height: 630 }] },
};

/** Fotos do portfólio 2026 (PDF) que entram na trajetória, antes das do Instagram. */
const PORTFOLIO_2026 = ["/media/images/set/trajetoria-pb.webp", "/media/images/retrato-2026.webp", "/media/images/set/estudio-entrevista.webp", "/media/images/set/primeira-capital-oficina.webp"].map(s => mediaSrc(s));

export default async function Sobre() {
  const photos = setPhotos(await getPublished(), await getFotosLivres());
  const marcas = await getMarcasSite();
  const grupo = (t: string) => marcas.filter(m => m.tipo === t);
  const agencias = grupo("agencia");
  // marcas: do banco; enquanto o banco não tiver nenhuma, usa a lista do mídia kit
  const marcasSite = grupo("marca").length ? grupo("marca") : K.brands.map(nome => ({ nome, logo: null as string | null, tipo: "marca" as const }));
  const logosDe = (l: typeof marcas) => l.filter(m => m.logo).map(m => ({ nome: m.nome, logo_url: m.logo! }));
  const nomesSem = (l: typeof marcas) => l.filter(m => !m.logo).map(m => m.nome);
  const kit = K.sections.flatMap(s => s.items.map(i => i.img)).filter((x, i, a) => a.indexOf(x) === i);
  const bastidores = K.sections.find(s => s.title === "Bastidores")!.items.map(i => i.img);
  const trajetoria = K.sections.find(s => s.title === "Trajetória")!.items.map(i => i.img);
  return (
    <main className="v2-page">
      <JsonLd data={{ "@context": "https://schema.org", ...personSchema }} />
      <section className="v2-works-head">
        <h1 className="v2-giant">Sobre</h1>
        <p className="v2-intro v2-sobre-sub">{T.sobreEquipe}</p>
      </section>

      {/* Retrato + quem é, em uma frase */}
      <section id="sobre" className="v2-section">
        <div className="v2-about v2-about-in">
          <Image className="v2-about-img" src={mediaSrc("/media/images/sobre-cadeira.webp")} alt="Áquila Oliveira sentado em uma cadeira, em frente a uma estante de livros"
            width={973} height={1600} preload sizes="(max-width: 820px) 100vw, 42vw" style={{ height: "auto" }} />
          <div className="v2-about-col">
            <p className="v2-lede v2-lede-xl">{T.aboutTxt}</p>
          </div>
        </div>
      </section>

      {/* 04 Números (lib/v2.ts → HIGHLIGHTS) + os do mídia kit */}
      <section className="v2-section v2-numbers" aria-label="Números">
        <SectionHead n="04" label="Números" aside="Views atualizadas pelo YouTube" />
        <div className="v2-num-grid">
          {HIGHLIGHTS.map(h => <div key={h.rotulo} className="v2-num"><strong>{h.valor}</strong><span className="v2-mono v2-dim">{h.rotulo}</span></div>)}
        </div>
        <p className="v2-mono v2-dim">Mídia kit · Instagram</p>
        <div className="v2-num-grid">
          {kitNumbers().filter(n => !HIGHLIGHTS.some(h => h.valor === n.v)).map(n => <div key={n.l} className="v2-num"><strong>{n.v}</strong><span className="v2-mono v2-dim">{n.l}</span></div>)}
        </div>
      </section>

      {/* 05 Com quem já trabalhei: agências e produtoras, marcas e instituições, artistas */}
      <section className="v2-section">
        <SectionHead n="05" label="Com quem já trabalhei" aside="Agências, marcas e artistas" />
        <div className="v2-names">
          {agencias.length > 0 && (
            <div className="v2-logos-grupo">
              <p className="v2-mono v2-dim">Agências e produtoras</p>
              {logosDe(agencias).length > 0 && <LogoWall logos={logosDe(agencias)} cor />}
              {nomesSem(agencias).length > 0 && <ul className="v2-clients-list">{nomesSem(agencias).map(c => <li key={c}>{c}</li>)}</ul>}
            </div>
          )}
          <div className="v2-logos-grupo">
            <p className="v2-mono v2-dim">Marcas e instituições</p>
            {logosDe(marcasSite).length > 0 && <LogoWall logos={logosDe(marcasSite)} />}
            {nomesSem(marcasSite).length > 0 && <ul className="v2-clients-list">{nomesSem(marcasSite).map(c => <li key={c}>{c}</li>)}</ul>}
          </div>
          <p className="v2-mono v2-dim">Artistas</p>
          <ul className="v2-clients-list">{K.artists.map(c => <li key={c}>{c}</li>)}</ul>
        </div>
      </section>

      {/* 06 No set: fotos de bastidor, cada uma ligada ao trabalho dela */}
      <PhotoWall photos={photos} />

      {/* Prática: parágrafo curto + as três frentes */}
      <section className="v2-section">
        <SectionHead n="07" label="Prática" title="Prática" />
        <p className="v2-intro">{T.sobrePratica}</p>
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

      {/* Trajetória: resumo curto antes, depois os tópicos */}
      <section className="v2-section">
        <SectionHead n="08" label="Trajetória" aside="2014 — 2026" title="Trajetória" />
        <p className="v2-intro">{T.sobreTraj}</p>
        <div className="v2-traj-wrap">
          <div className="v2-traj-photo"><Slides imgs={[...PORTFOLIO_2026, ...trajetoria.slice(1), ...bastidores]} every={2200} alt="Áquila Oliveira" /></div>
          <div>
            <ul className="v2-traj">
              {TRAJ.map(x => <li key={x.y}><span className="v2-mono v2-acc">{x.y}</span><p>{x.pt}</p></li>)}
            </ul>
            <div className="v2-form">
              <span className="v2-mono v2-dim">Formação</span>
              <p>{FORMACAO}</p>
            </div>
          </div>
        </div>
      </section>

      <PhotoBand imgs={kit} square reverse />

      {/* Destaques do Instagram (do mídia kit) */}
      <section className="v2-section">
        <SectionHead n="09" label="Instagram" aside={`@${K.handle}`} title="Em cena" />
        <div className="v2-highlights">
          {topPosts(6).map(it => (
            <a key={it.img} href={K.instagram} target="_blank" rel="noopener">
              <Image src={it.img} alt="Áquila Oliveira em cena" width={558} height={558}
                sizes="(max-width: 820px) 50vw, 33vw" unoptimized={!canOptimize(it.img)} />
              <span className="v2-mono v2-dim v2-ico"><Heart aria-hidden />{it.likes} curtidas{it.video ? " · vídeo" : ""}</span>
            </a>
          ))}
        </div>
        <div className="v2-center"><a href={K.instagram} target="_blank" rel="noopener" className="v2-pill"><InstagramLogo aria-hidden /> Instagram @{K.handle} <ArrowUpRight className="is-up" aria-hidden /></a></div>
      </section>

      {/* Fechamento */}
      <section className="v2-section">
        <p className="v2-statement-xl v2-purpose">{T.sobreProposito.toUpperCase()}</p>
      </section>

      <Foot imgs={photos.map(p => p.img)} />
    </main>
  );
}
