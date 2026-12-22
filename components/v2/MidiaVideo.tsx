"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { nextMilestones, track, type Milestone } from "@/lib/track";

/**
 * Vídeo de bastidor na galeria do projeto: toca mudo e em loop só enquanto está na tela (como um GIF)
 * e carrega só quando chega perto. Um toque liga/desliga o som.
 * Vídeo vertical aparece em pé, inteiro: a proporção vem do poster (antes de baixar o vídeo) ou do próprio vídeo.
 */
export default function MidiaVideo({ src, poster, legenda, slug }: { src: string; poster?: string | null; legenda?: string | null; slug?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [som, setSom] = useState(false);
  const [ratio, setRatio] = useState<number | null>(null); // largura/altura, só quando é vertical
  const sent = useRef(new Set<Milestone>());
  const somSent = useRef(false);
  const tag = slug || "bastidores";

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

  const medir = (w: number, h: number) => { if (w > 0 && h > w) setRatio(w / h); };
  useEffect(() => {
    if (!poster) return;
    const img = new Image();
    img.onload = () => medir(img.naturalWidth, img.naturalHeight);
    img.src = poster;
    return () => { img.onload = null; };
  }, [poster]);

  const toggleSom = () => {
    setSom(s => {
      const next = !s;
      if (next && !somSent.current) {
        somSent.current = true;
        track("video_interacao", { slug: tag, local: "bastidores", acao: "som" });
      }
      return next;
    });
  };

  return (
    <figure className={`v2-gal-item v2-gal-video${ratio ? " is-vert" : ""}`} style={ratio ? { "--ratio": ratio } as CSSProperties : undefined}>
      <video ref={ref} src={src} poster={poster ?? undefined} muted={!som} loop playsInline preload="none"
        onClick={toggleSom}
        onLoadedMetadata={e => medir(e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
        onTimeUpdate={e => {
          const { duration, currentTime } = e.currentTarget;
          if (!duration || !Number.isFinite(duration)) return;
          for (const marco of nextMilestones(currentTime / duration, sent.current)) {
            sent.current.add(marco);
            track("video_interacao", { slug: tag, local: "bastidores", acao: "progresso", marco });
          }
        }}
        onError={() => track("saude_site", { tipo: "erro_video", detalhe: `${tag}:bastidores` })}
        aria-label={legenda ?? "Vídeo de bastidor"} />
      <button type="button" className="v2-gal-som v2-mono" onClick={toggleSom} aria-pressed={som}>{som ? "som ligado" : "som"}</button>
      {legenda && <figcaption className="v2-mono v2-dim">{legenda}</figcaption>}
    </figure>
  );
}
