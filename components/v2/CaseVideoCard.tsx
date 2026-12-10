"use client";
import { useState } from "react";
import { Play } from "./Icon";

/** Capa leve do vídeo; o player só carrega quando a pessoa clica. */
export default function CaseVideoCard({ titulo, embed, thumb }: { titulo: string; embed: string; thumb: string | null }) {
  const [on, setOn] = useState(false);
  return (
    <figure className="v2-case-video">
      <div className="v2-embed">
        {on ? <iframe src={embed} title={titulo} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen />
          : (
            <button type="button" className="v2-case-play" onClick={() => setOn(true)} aria-label={`Assistir: ${titulo}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {thumb && <img src={thumb} alt="" loading="lazy" />}
              <span className="v2-ico"><Play weight="fill" aria-hidden /></span>
            </button>
          )}
      </div>
      <figcaption className="v2-mono v2-dim">{titulo}</figcaption>
    </figure>
  );
}
