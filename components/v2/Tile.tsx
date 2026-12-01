"use client";
import Link from "next/link";
import { useRef } from "react";
import type { Project } from "@/lib/types";

/** Obra: imagem com cantos arredondados; se tiver clipe, o vídeo toca ao passar o mouse. */
export default function Tile({ p, size = "m", eager = false }: { p: Project; size?: "s" | "m" | "l"; eager?: boolean }) {
  const vid = useRef<HTMLVideoElement>(null);
  const clip = p.clip_webm_url || p.clip_mp4_url;
  const play = () => { vid.current?.play().catch(() => {}); };
  const stop = () => { const v = vid.current; if (v) { v.pause(); v.currentTime = 0; } };

  return (
    <Link href={`/projeto/${p.slug}`} className={`v2-tile v2-tile-${size}`} onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}>
      <div className="v2-media">
        {p.cover_url && <img src={p.cover_url} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />}
        {clip && (
          <video ref={vid} muted loop playsInline preload="none" poster={p.cover_url ?? undefined}>
            {p.clip_webm_url && <source src={p.clip_webm_url} type="video/webm" />}
            {p.clip_mp4_url && <source src={p.clip_mp4_url} type="video/mp4" />}
          </video>
        )}
        {clip && <span className="v2-live v2-mono">● vídeo</span>}
        <div className="v2-over">
          <span className="v2-mono">{p.client}</span>
          <strong>{p.title}</strong>
        </div>
      </div>
    </Link>
  );
}
