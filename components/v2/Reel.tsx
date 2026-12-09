"use client";
import { ArrowRight } from "./Icon";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Clip = { src: string; poster?: string; title: string; client: string; slug: string };

/** Reel da v2: toca os vídeos atuais um depois do outro, com transição suave, e mostra de qual projeto é cada trecho. */
export default function Reel({ clips }: { clips: Clip[] }) {
  const [i, setI] = useState(0);
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const wrap = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  // só toca quando o reel está na tela
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    refs.current.forEach((v, k) => {
      if (!v) return;
      if (k === i && inView) {
        v.currentTime = 0;
        v.play().catch(() => {});
      } else v.pause();
    });
  }, [i, inView]);

  if (!clips.length) return null;
  const next = () => setI(n => (n + 1) % clips.length);
  const c = clips[i];

  return (
    <div ref={wrap} className="v2-reel-frame">
      {clips.map((clip, k) => (
        <video
          key={clip.src}
          ref={el => { refs.current[k] = el; }}
          className={k === i ? "is-on" : ""}
          muted
          playsInline
          preload={k === i || k === (i + 1) % clips.length ? "auto" : "none"}
          poster={clip.poster}
          onEnded={next}
          src={clip.src}
        />
      ))}
      <div className="v2-over">
        <span className="v2-mono">Reel · {String(i + 1).padStart(2, "0")}/{String(clips.length).padStart(2, "0")} · {c.client}</span>
        <Link href={`/projeto/${c.slug}`}><strong className="v2-ico">{c.title} <ArrowRight aria-hidden /></strong></Link>
      </div>
      <div className="v2-reel-dots" role="tablist" aria-label="Trechos do reel">
        {clips.map((clip, k) => (
          <button key={clip.src} role="tab" aria-selected={k === i} aria-label={clip.title} className={k === i ? "is-on" : ""} onClick={() => setI(k)} />
        ))}
      </div>
    </div>
  );
}
