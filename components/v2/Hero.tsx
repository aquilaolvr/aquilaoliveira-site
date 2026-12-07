"use client";
import { useEffect, useRef, useState } from "react";

export type HeroClip = { src: string; poster?: string; label?: string };

/**
 * Abertura da v2: vídeo principal em tela cheia com a marca por cima.
 * Com um vídeo só (o corte de 1 a 1min30 dos melhores trabalhos), ele fica em loop.
 * Enquanto esse corte não existe, passa pelos clipes atuais em sequência.
 */
export default function Hero({ clips }: { clips: HeroClip[] }) {
  const [i, setI] = useState(0);
  const [muted, setMuted] = useState(true);
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const single = clips.length === 1;

  useEffect(() => {
    refs.current.forEach((v, k) => {
      if (!v) return;
      if (k === i) { v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
    });
  }, [i]);

  useEffect(() => {
    refs.current.forEach(v => { if (v) v.muted = muted; });
  }, [muted]);

  if (!clips.length) return null;
  const c = clips[i];

  return (
    <section className="v2-hero2" aria-label="Vídeo dos melhores trabalhos">
      {clips.map((clip, k) => (
        <video
          key={clip.src}
          ref={el => { refs.current[k] = el; }}
          className={k === i ? "is-on" : ""}
          muted
          playsInline
          loop={single}
          autoPlay={k === 0}
          preload={k <= 1 ? "auto" : "metadata"}
          poster={clip.poster}
          onEnded={() => setI(n => (n + 1) % clips.length)}
          src={clip.src}
        />
      ))}
      <div className="v2-hero2-shade" aria-hidden />
      <h1 className="v2-wordmark v2-hero2-mark" aria-label="Áquila Oliveira">
        <span className="v2-orb" aria-hidden />
        <span>ÁQUILA</span>
      </h1>
      <div className="v2-hero2-bar v2-mono">
        <span>{single ? "Reel 2014 — 2026" : `Reel · ${c.label ?? ""}`}</span>
        <button className="v2-pill v2-pill-sm" onClick={() => setMuted(m => !m)} aria-pressed={!muted}>
          {muted ? "Ligar som" : "Desligar som"}
        </button>
      </div>
    </section>
  );
}
