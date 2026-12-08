"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import Slides from "./Slides";
import { useVertical } from "@/lib/useVertical";

export type ZeroItem = {
  slug: string; title: string; client: string; line: string; cover: string; stills?: string[]; views?: string | null;
  /** prévia horizontal (16:9) */
  video?: string;
  /** prévia vertical (9:16) */
  vvideo?: string;
  /** trabalho vertical de origem: fica fora da lista no computador (aparece só no carrossel) */
  vertical?: boolean;
};

/** Um projeto no estilo da ZERO: card arredondado, vídeo tocando sozinho quando aparece na tela. Em pé (9:16) quando a prévia é vertical. */
function ZeroCard({ p, tall }: { p: ZeroItem; tall: boolean }) {
  const vid = useRef<HTMLVideoElement>(null);
  const src = tall ? p.vvideo : p.video;
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, [src]);

  return (
    <article className="v2-zero-item">
      <Link href={`/projeto/${p.slug}`} className={`v2-zero-card${tall ? " is-tall" : ""}`}>
        {src
          ? <video key={src} ref={vid} muted loop playsInline preload="none" poster={tall ? undefined : p.cover} src={src} />
          : p.stills && p.stills.length > 1
            ? <Slides imgs={[p.cover, ...p.stills.filter(s => s !== p.cover)]} every={2200} />
            : <img src={p.cover} alt="" loading="lazy" decoding="async" />}
        <div className="v2-zero-over">
          <span className="v2-mono">{p.client}</span>
          <strong>{p.line}</strong>
        </div>
        {p.views && <span className="v2-views v2-mono">▶ {p.views} views</span>}
      </Link>
    </article>
  );
}

/**
 * Celular (tela em pé): primeiro os trabalhos com prévia vertical, em 9:16 e sem cortar; depois os outros.
 * Computador (tela deitada): só o material horizontal.
 */
export default function ZeroList({ items }: { items: ZeroItem[] }) {
  const vertical = useVertical();
  const list = vertical
    ? [...items.filter(p => p.vvideo), ...items.filter(p => !p.vvideo && !p.vertical)]
    : items.filter(p => !p.vertical);
  return <div className="v2-zero-list">{list.map(p => <ZeroCard key={p.slug} p={p} tall={!!vertical && !!p.vvideo} />)}</div>;
}
