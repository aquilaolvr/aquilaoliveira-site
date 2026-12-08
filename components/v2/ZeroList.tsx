"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Slides from "./Slides";

export type ZeroItem = { slug: string; title: string; client: string; line: string; cover: string; video?: string; stills?: string[]; views?: string | null; emoji: string };

/** Um projeto no estilo da ZERO: emoji centralizado, card arredondado de largura total, vídeo tocando sozinho quando aparece na tela. */
function ZeroCard({ p }: { p: ZeroItem }) {
  const vid = useRef<HTMLVideoElement>(null);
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
  }, [p.video]);

  return (
    <article className="v2-zero-item">
      <span className="v2-emoji" aria-hidden>{p.emoji}</span>
      <Link href={`/projeto/${p.slug}`} className="v2-zero-card">
        {!p.video && p.stills && p.stills.length > 1
          ? <Slides imgs={[p.cover, ...p.stills.filter(s => s !== p.cover)]} every={2200} eager={false} />
          : <Image src={p.cover} alt="" fill sizes="100vw" unoptimized={!p.cover.startsWith("/media/")} />}
        {p.video && (
          <video ref={vid} className={playingFrame ? "is-ready" : ""} muted loop playsInline preload="none" src={p.video}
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

export default function ZeroList({ items }: { items: ZeroItem[] }) {
  return <div className="v2-zero-list">{items.map(p => <ZeroCard key={p.slug} p={p} />)}</div>;
}
