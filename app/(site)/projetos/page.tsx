import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import Foot from "@/components/v2/Foot";
import { getFotosLivres } from "@/lib/fotos";
import FaixaMarcas from "@/components/v2/FaixaMarcas";
import Gallery from "@/components/v2/Gallery";
import Memories from "@/components/v2/Memories";
import SectionHead from "@/components/v2/SectionHead";
import ZeroList from "@/components/v2/ZeroList";
import { getPublished } from "@/lib/projects";
import { fmtViews, homeProjects, setPhotos } from "@/lib/v2";
import { OG_IMAGE, SITE_URL } from "@/lib/site";
import { CATEGORIAS_VISIVEIS, categoriasDe } from "@/lib/tags";
import { getCategorias } from "@/lib/categorias";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Projetos",
  description: "Cada projeto, uma história: videoclipes, televisão, aftermovies, festivais, cobertura em tempo real, publicidade, documentários e comunicação política dirigidos por Áquila Oliveira.",
  alternates: { canonical: "/projetos" },
  openGraph: { url: "/projetos", title: "Projetos — Áquila Oliveira", images: [{ url: OG_IMAGE, width: 1200, height: 630 }] },
};

export default async function Projetos() {
  const all = await getPublished();
  // Selecionados: mesma ordem da antiga lista da home (lib/v2.ts → HOME_ORDER), agora com os festivais
  const home = homeProjects(all);
  const featured = home.filter(p => p.featured && p.cover_url);
  const hClip = (p: typeof all[number]) => p.clip_mp4_url ?? p.clip_webm_url ?? undefined;
  const vClip = (p: typeof all[number]) => p.clip_v_mp4_url ?? p.clip_v_webm_url ?? undefined;
  // Memórias da abertura: primeiro os da home, depois o resto do acervo, só com capa
  const memories = [...home, ...all.filter(p => !home.includes(p))].filter(p => p.cover_url).map(p => ({
    slug: p.slug, title: p.title ?? "", cover: p.cover_url!, clip: p.orientation !== "v" ? p.clip_mp4_url ?? undefined : undefined,
  }));
  // descrição curta para o lado do vídeo: até ~220 caracteres, cortando numa palavra
  const short = (t: string | null | undefined) => {
    const d = (t ?? "").split(/Ficha técnica:/i)[0].trim();
    return d.length > 220 ? `${d.slice(0, 220).replace(/\s+\S*$/, "")}…` : d || undefined;
  };
  const todas = await getCategorias();
  const items = all.map(p => { const c = categoriasDe(p, todas); return { p, tags: c.categoria, setores: c.setor }; });
  const usadas = new Set(items.flatMap(i => [...i.tags, ...i.setores]));
  const opcoes = (tipo: "categoria" | "setor") => todas.filter(c => c.tipo === tipo && usadas.has(c.slug)).map(c => ({ key: c.slug, label: c.nome }));
  const cats = opcoes("categoria"), setores = opcoes("setor");

  return (
    <main className="v2-page">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Projetos — Áquila Oliveira", url: `${SITE_URL}/projetos`,
        mainEntity: { "@type": "ItemList", numberOfItems: all.length,
          itemListElement: all.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/projeto/${p.slug}`, name: p.title })) } }} />

      <Memories items={memories} />

      {/* Acervo completo logo após a abertura: filtros no topo, depois a grade */}
      <section id="projetos" className="v2-section v2-archive-head">
        <SectionHead n="02" label="Acervo completo" aside={`2014 — 2026 · ${all.length} obras`} />
      </section>
      <Gallery items={items} cats={cats} setores={setores} visible={CATEGORIAS_VISIVEIS} />

      {/* Selecionados: vídeo tocando, menor e centralizado, com a descrição ao lado (em pé no celular quando há prévia vertical) */}
      <section className="v2-section">
        <SectionHead n="03" label="Selecionados" aside="Em vídeo" />
        <ZeroList items={featured.map(p => ({
          slug: p.slug, title: p.title ?? "", client: p.client ?? "",
          line: p.role ?? "", desc: short(p.description),
          cover: p.cover_url!, video: hClip(p), vvideo: vClip(p), vertical: p.orientation === "v",
          stills: p.stills, views: fmtViews(p.results?.views),
        }))} />
      </section>

      <FaixaMarcas />
      <Foot imgs={setPhotos(all, await getFotosLivres()).map(p => p.img)} />
    </main>
  );
}
