"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { WarpCarousel, type WarpCard } from "@/components/ui/warp-carousel";

export type WarpItem = { slug: string; title: string; client: string; role: string; year: string; cover: string; video?: string; emoji: string };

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
  // No celular o carrossel mostra só as capas: vídeo dentro do 3D pesa demais no processador.
  const [lite] = useState(() => typeof window !== "undefined" && window.matchMedia("(hover: none), (max-width: 760px)").matches);

  // O 3D é a parte mais pesada da home: só monta quando a pessoa chega perto dele.
  const stage = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = stage.current;
    if (!el || near) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  // O canvas não enxerga variáveis CSS: lê a família real da fonte da v2 (Inter Tight via next/font).
  useEffect(() => {
    const el = document.querySelector(".v2");
    if (el) setFont(getComputedStyle(el).fontFamily);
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
        {!near ? <div style={{ minHeight: 460, height: "100%", background: "#f0f0f0" }} aria-hidden /> : <WarpCarousel
          cards={cards}
          index={i}
          onIndexChange={setI}
          background="#f0f0f0"
          font={font}
          interval={4.2}
          step={1}
          ariaLabel="Projetos em destaque"
          style={{ minHeight: 460 }}
        />}
      </div>
      {front && (
        <div className="v2-warp-cap" aria-live="polite">
          <span className="v2-emoji" aria-hidden>{front.emoji}</span>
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
