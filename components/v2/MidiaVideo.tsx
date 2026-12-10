"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Vídeo de bastidor na galeria do projeto: toca mudo e em loop só enquanto está na tela (como um GIF)
 * e carrega só quando chega perto. Um toque liga/desliga o som.
 */
export default function MidiaVideo({ src, poster, legenda }: { src: string; poster?: string | null; legenda?: string | null }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [som, setSom] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (v.preload !== "auto") v.preload = "auto"; v.play().catch(() => {}); }
      else v.pause();
    }, { rootMargin: "200px 0px", threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <figure className="v2-gal-item v2-gal-video">
      <video ref={ref} src={src} poster={poster ?? undefined} muted={!som} loop playsInline preload="none"
        onClick={() => setSom(s => !s)} aria-label={legenda ?? "Vídeo de bastidor"} />
      <button type="button" className="v2-gal-som v2-mono" onClick={() => setSom(s => !s)} aria-pressed={som}>{som ? "som ligado" : "som"}</button>
      {legenda && <figcaption className="v2-mono v2-dim">{legenda}</figcaption>}
    </figure>
  );
}
