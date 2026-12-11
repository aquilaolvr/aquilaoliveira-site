"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { WarpCarousel, type WarpCard } from "@/components/ui/warp-carousel";
import { track } from "@/lib/track";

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

/** Destaques da v2: o anel 3D (WarpCarousel) só com vídeo em movimento. Sem legenda embaixo: clicar no cartão da frente abre o projeto. */
export default function FeaturedWarp({ items }: { items: WarpItem[] }) {
  const [i, setI] = useState(0);
  const router = useRouter();
  const [mount, setMount] = useState<{ font: string; lite: boolean } | null>(null);
  const [ready, setReady] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const mountAt = useRef(0);
  const readyLogged = useRef(false);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    mountAt.current = performance.now();
    // No celular o carrossel mostra só as capas: vídeo dentro do 3D pesa demais no processador.
    const lite = window.matchMedia("(hover: none), (max-width: 760px)").matches;
    // O canvas precisa do nome real da fonte, inclusive quando vem de next/font.
    const font = getComputedStyle(el).fontFamily;
    setMount({ font, lite });
  }, []);

  const lite = mount?.lite ?? false;
  const cards = useMemo<WarpCard[]>(() => items.map(p => ({
    title: twoLines(p.title),
    value: "", // sem número no cartão
    footer: p.client,
    detail: "none",
    numeral: ["#ffffff", "#ff8a5c"],
    glow: "#ff7a45",
    image: p.cover,
    video: lite ? undefined : p.video,
    mesh: ["#1a0a04", "#3a1206", "#0b0b0b", "#ff5a1f"],
  })), [items, lite]);

  const first = items[0];
  const prev = items.length > 1 ? items[items.length - 1] : null;
  const next = items.length > 1 ? items[1] : null;
  const cors = (src: string) => (/^https?:/.test(src) ? "anonymous" : undefined);

  return (
    <div className="v2-warp">
      <div ref={stage} className="v2-warp-stage">
        {mount && <WarpCarousel
          cards={cards}
          index={i}
          onIndexChange={setI}
          onFrontClick={k => {
            const p = items[k];
            if (p) {
              track("projeto_clique", { slug: p.slug, origem: "carrossel" });
              router.push(`/projeto/${p.slug}`);
            }
          }}
          onInteract={(acao, k) => {
            track("carrossel_interacao", { acao, slug: items[k]?.slug });
          }}
          onReady={() => {
            setReady(true);
            if (!readyLogged.current) {
              readyLogged.current = true;
              track("saude_site", {
                tipo: "carrossel_pronto",
                detalhe: lite ? "lite" : "webgl",
                ms: mountAt.current ? Math.round(performance.now() - mountAt.current) : undefined,
              });
            }
          }}
          background="#000"
          font={mount.font}
          interval={4.2}
          step={1}
          ariaLabel="Destaques: clique no cartão da frente para abrir o projeto"
          style={{ minHeight: 460 }}
        />}
        {first && (
          <div className={`v2-warp-preview${ready ? " is-done" : ""}`} aria-hidden="true">
            {prev && (
              <div className="v2-warp-preview-side is-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={prev.cover} alt="" decoding="async" crossOrigin={cors(prev.cover)} />
              </div>
            )}
            <div className="v2-warp-preview-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={first.cover} alt="" decoding="async" crossOrigin={cors(first.cover)} />
              <div className="v2-warp-preview-scrim" />
              <span className="v2-warp-preview-title">{twoLines(first.title)}</span>
              <span className="v2-warp-preview-foot">{first.client}</span>
            </div>
            {next && (
              <div className="v2-warp-preview-side is-right">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={next.cover} alt="" decoding="async" crossOrigin={cors(next.cover)} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
