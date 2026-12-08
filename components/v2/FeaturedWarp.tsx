"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { WarpCard } from "@/components/ui/warp-carousel";

const WarpCarousel = dynamic(() => import("@/components/ui/warp-carousel").then(mod => mod.WarpCarousel), { ssr: false });

export type WarpItem = { slug: string; title: string; client: string; role: string; year: string; cover: string; video?: string };

/** Quebra o título em duas linhas mais ou menos iguais (o cartão mostra 2 linhas no topo). */
function twoLines(t: string) {
  const w = t.split(" ");
  if (w.length < 2) return t;
  let best = 1, diff = Infinity;
  for (let i = 1; i < w.length; i++) {
    const d = Math.abs(w.slice(0, i).join(" ").length - w.slice(i).join(" ").length);
    if (d < diff) { diff = d; best = i; }
  }
  return `${w.slice(0, best).join(" ")}\n${w.slice(best).join(" ")}`;
}

/** Galeria de destaques da v2: o anel 3D (WarpCarousel) com as capas dos projetos e uma legenda que acompanha o cartão da frente. */
export default function FeaturedWarp({ items }: { items: WarpItem[] }) {
  const [i, setI] = useState(0);
  const [font, setFont] = useState<string | undefined>();
  const [lite, setLite] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      // No celular o carrossel mostra só as capas: vídeo dentro do 3D pesa demais no processador.
      setLite(window.matchMedia("(hover: none), (max-width: 760px)").matches);
      // O canvas precisa do nome real da fonte, inclusive quando vem de next/font.
      setFont(getComputedStyle(el).fontFamily);
      observer.disconnect();
    }, { rootMargin: "600px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cards = useMemo<WarpCard[]>(() => items.map((p, n) => ({
    title: twoLines(p.title),
    value: String(n + 1).padStart(2, "0"),
    footer: p.client,
    detail: "none",
    numeral: ["#ffffff", "#ff8a5c"],
    glow: "#ff7a45",
    image: p.cover,
    video: lite ? undefined : p.video,
    mesh: ["#1a0a04", "#3a1206", "#0b0b0b", "#ff5a1f"],
  })), [items, lite]);

  const front = items[((i % items.length) + items.length) % items.length];

  return (
    <div className="v2-warp">
      <div ref={stage} className="v2-warp-stage">
        {font && <WarpCarousel
          cards={cards}
          index={i}
          onIndexChange={setI}
          background="#f0f0f0"
          glows={false}
          font={font}
          interval={4.2}
          step={1}
          ariaLabel="Projetos em destaque"
          style={{ minHeight: 460 }}
        />}
      </div>
      {front && (
        <div className="v2-warp-cap" aria-live="polite">
          {/* luz laranja na linha de baixo: acende de novo a cada projeto que vira para a frente */}
          <span key={i} className="v2-warp-line" aria-hidden />
          <div>
            <p className="v2-mono v2-dim">{front.client}{front.year ? ` · ${front.year}` : ""}</p>
            <h3>{front.title}</h3>
            <p className="v2-mono v2-dim">{front.role}</p>
          </div>
          <Link href={`/projeto/${front.slug}`} className="v2-pill">Ver projeto →</Link>
        </div>
      )}
      <p className="v2-mono v2-dim v2-warp-hint">Arraste, clique nas laterais ou use ← →</p>
    </div>
  );
}
