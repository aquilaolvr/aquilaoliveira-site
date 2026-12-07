"use client";
import Link from "next/link";
import { useRef, useState } from "react";

export type Photo = { img: string; href: string; label: string; cta: string };

/**
 * Galeria de fotos de bastidor logo depois do vídeo: as fotos passam devagar de lado,
 * param quando o mouse entra, e um cursor "Ver projeto" acompanha o ponteiro. Cada foto leva ao trabalho dela.
 */
export default function PhotoWall({ photos }: { photos: Photo[] }) {
  const [hover, setHover] = useState<Photo | null>(null);
  const cur = useRef<HTMLDivElement>(null);

  const move = (e: React.PointerEvent) => {
    const el = cur.current;
    if (el) el.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  };

  return (
    <section className="v2-photos" onPointerMove={move} onPointerLeave={() => setHover(null)}>
      <div className="v2-photos-head">
        <p className="v2-mono v2-dim">No set</p>
        <p className="v2-mono v2-dim">Clique numa foto para ver o trabalho</p>
      </div>
      <div className="v2-photos-track">
        {[...photos, ...photos].map((p, k) => (
          <Link
            key={k}
            href={p.href}
            className="v2-photo"
            aria-hidden={k >= photos.length ? true : undefined}
            tabIndex={k >= photos.length ? -1 : undefined}
            onPointerEnter={() => setHover(p)}
            onFocus={() => setHover(p)}
          >
            <img src={p.img} alt={p.label} loading={k < 6 ? "eager" : "lazy"} decoding="async" />
            <span className="v2-photo-cap v2-mono">{p.label}</span>
          </Link>
        ))}
      </div>
      <div ref={cur} className={`v2-cursor${hover ? " is-on" : ""}`} aria-hidden>
        <span>{hover?.cta ?? "Ver projeto"} →</span>
        <small>{hover?.label}</small>
      </div>
    </section>
  );
}
