"use client";
import { Play } from "./Icon";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import Slides from "./Slides";
import type { Project } from "@/lib/types";
import { canOptimize } from "@/lib/media";
import { track } from "@/lib/track";

const TILE_SIZES = {
  s: "(max-width: 820px) 50vw, 33vw",
  m: "(max-width: 820px) 100vw, 50vw",
  l: "100vw",
};

/** Obra: imagem com cantos arredondados; se tiver clipe, o vídeo toca ao passar o mouse. */
export default function Tile({ p, size = "m", eager = false }: { p: Project; size?: "s" | "m" | "l"; eager?: boolean }) {
  const vid = useRef<HTMLVideoElement>(null);
  const clip = p.clip_webm_url || p.clip_mp4_url;
  const [over, setOver] = useState(false);
  const [playingFrame, setPlayingFrame] = useState(false);
  const play = () => { setOver(true); vid.current?.play().catch(() => {}); };
  const stop = () => { setOver(false); const v = vid.current; if (v) { v.pause(); v.currentTime = 0; } };
  const gallery = !clip && p.cover_url && p.stills?.length ? [p.cover_url, ...p.stills.filter(s => s !== p.cover_url)] : null;

  return (
    <Link href={`/projeto/${p.slug}`} className={`v2-tile v2-tile-${size}`}
      onClick={() => track("projeto_clique", { slug: p.slug, origem: "galeria" })}
      onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}>
      <div className="v2-media">
        {gallery
          ? <Slides imgs={gallery} run={over} every={900} eager={eager} sizes={TILE_SIZES[size]} />
          : p.cover_url && <Image src={p.cover_url} alt="" fill sizes={TILE_SIZES[size]}
              loading={eager ? "eager" : "lazy"} unoptimized={!canOptimize(p.cover_url)} />}
        {clip && (
          <video ref={vid} className={playingFrame ? "is-ready" : ""} muted loop playsInline preload="none"
            onPlaying={() => setPlayingFrame(true)}>
            {p.clip_mp4_url && <source src={p.clip_mp4_url} type="video/mp4" />}
            {p.clip_webm_url && <source src={p.clip_webm_url} type="video/webm" />}
          </video>
        )}
        {clip && <span className="v2-live v2-mono v2-ico"><Play weight="fill" aria-hidden />vídeo</span>}
        <div className="v2-over">
          <span className="v2-mono">{p.client}</span>
          <strong>{p.title}</strong>
        </div>
      </div>
    </Link>
  );
}
