"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
  const [playingFrame, setPlayingFrame] = useState(false);
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    let inView = false;
    const sync = () => {
      if (inView && document.visibilityState === "visible") v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      inView = e.intersectionRatio >= 0.25;
      sync();
    }, { threshold: 0.25 });
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [src]);

  return (
    <article className="v2-zero-item">
      <Link href={`/projeto/${p.slug}`} className={`v2-zero-card${tall ? " is-tall" : ""}`}>
        {!src && p.stills && p.stills.length > 1
          ? <Slides imgs={[p.cover, ...p.stills.filter(s => s !== p.cover)]} every={2200} eager={false} />
          : <Image src={p.cover} alt="" fill sizes="100vw" unoptimized={!p.cover.startsWith("/media/")} />}
        {src && (
          <video ref={vid} className={playingFrame ? "is-ready" : ""} muted loop playsInline preload="none" src={src}
            onPlaying={() => setPlayingFrame(true)} />
        )}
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
  return <div className="v2-zero-list">{list.map(p => { const tall = !!vertical && !!p.vvideo; return <ZeroCard key={`${p.slug}-${tall ? "v" : "h"}`} p={p} tall={tall} />; })}</div>;
}
