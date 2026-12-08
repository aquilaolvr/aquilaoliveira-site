"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Photo = { img: string; href: string; label: string; cta: string };

/** Velocidade do passeio automático (px por segundo). */
const SPEED = 28;

/**
 * Galeria de fotos de bastidor logo depois do vídeo: rolagem infinita de lado.
 * Passa sozinha devagar; a pessoa pode arrastar (mouse) ou deslizar (dedo) para girar, com embalo.
 * No computador para quando o mouse entra, e um cursor "Ver projeto" acompanha o ponteiro.
 * A página não anda de lado: só a faixa se move. Cada foto leva ao trabalho dela.
 */
export default function PhotoWall({ photos }: { photos: Photo[] }) {
  const [hover, setHover] = useState<Photo | null>(null);
  const cur = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const st = useRef({ x: 0, v: 0, drag: false, id: -1, lastX: 0, lastT: 0, moved: 0, paused: false });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, prev = performance.now();
    const tick = (t: number) => {
      const s = st.current, dt = Math.min(0.05, (t - prev) / 1000);
      prev = t;
      if (!s.drag) {
        s.x += s.v * dt;
        s.v *= Math.pow(0.04, dt); // embalo que vai parando
        if (Math.abs(s.v) < 5) s.v = 0;
        if (!s.paused && !reduce && s.v === 0) s.x -= SPEED * dt;
      }
      const half = el.scrollWidth / 2;
      if (half > 0) { s.x %= half; if (s.x > 0) s.x -= half; }
      el.style.transform = `translate3d(${s.x}px,0,0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const s = st.current;
    Object.assign(s, { drag: true, id: e.pointerId, lastX: e.clientX, lastT: performance.now(), moved: 0, v: 0 });
  };
  const moveDrag = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s.drag || e.pointerId !== s.id) return;
    const now = performance.now(), dx = e.clientX - s.lastX;
    s.x += dx;
    s.moved += Math.abs(dx);
    if (s.moved > 6) track.current?.setPointerCapture?.(e.pointerId);
    const dt = Math.max(1, now - s.lastT) / 1000;
    s.v = s.v * 0.6 + (dx / dt) * 0.4;
    s.lastX = e.clientX; s.lastT = now;
  };
  const up = (e: React.PointerEvent) => {
    const s = st.current;
    if (e.pointerId !== s.id) return;
    s.drag = false;
    if (performance.now() - s.lastT > 80) s.v = 0; // soltou parado: sem embalo
    s.v = Math.max(-3000, Math.min(3000, s.v));
  };

  const pointer = (e: React.PointerEvent) => {
    const el = cur.current;
    if (el) el.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  };

  return (
    <section className="v2-photos" onPointerMove={pointer}
      onPointerEnter={e => { if (e.pointerType === "mouse") st.current.paused = true; }}
      onPointerLeave={() => { setHover(null); st.current.paused = false; }}>
      <div className="v2-photos-head">
        <p className="v2-mono v2-dim">No set</p>
        <p className="v2-mono v2-dim">Arraste para girar · clique numa foto para ver o trabalho</p>
      </div>
      <div className="v2-photos-view">
        <div ref={track} className="v2-photos-track"
          onPointerDown={down} onPointerMove={moveDrag} onPointerUp={up} onPointerCancel={up}
          onClickCapture={e => { if (st.current.moved > 6) { e.preventDefault(); e.stopPropagation(); } }}
          onDragStart={e => e.preventDefault()}>
          {[...photos, ...photos].map((p, k) => (
            <Link
              key={k}
              href={p.href}
              className="v2-photo"
              draggable={false}
              aria-hidden={k >= photos.length ? true : undefined}
              tabIndex={k >= photos.length ? -1 : undefined}
              onPointerEnter={() => setHover(p)}
              onFocus={() => setHover(p)}
            >
              <img src={p.img} alt={p.label} loading={k < 6 ? "eager" : "lazy"} decoding="async" draggable={false} />
              <span className="v2-photo-cap v2-mono">{p.label}</span>
            </Link>
          ))}
        </div>
      </div>
      <div ref={cur} className={`v2-cursor${hover ? " is-on" : ""}`} aria-hidden>
        <span>{hover?.cta ?? "Ver projeto"} →</span>
        <small>{hover?.label}</small>
      </div>
    </section>
  );
}
