"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import Slides from "./Slides";
import type { Project } from "@/lib/types";

/** Obra: imagem com cantos arredondados; se tiver clipe, o vídeo toca ao passar o mouse. */
export default function Tile({ p, size = "m", eager = false }: { p: Project; size?: "s" | "m" | "l"; eager?: boolean }) {
  const vid = useRef<HTMLVideoElement>(null);
  const clip = p.clip_webm_url || p.clip_mp4_url;
  const [over, setOver] = useState(false);
  const play = () => { setOver(true); vid.current?.play().catch(() => {}); };
  const stop = () => { setOver(false); const v = vid.current; if (v) { v.pause(); v.currentTime = 0; } };
  const gallery = !clip && p.cover_url && p.stills?.length ? [p.cover_url, ...p.stills.filter(s => s !== p.cover_url)] : null;

  return (
    <Link href={`/projeto/${p.slug}`} className={`v2-tile v2-tile-${size}`} onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}>
      <div className="v2-media">
        {gallery
          ? <Slides imgs={gallery} run={over} every={900} />
          : p.cover_url && <img src={p.cover_url} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />}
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
