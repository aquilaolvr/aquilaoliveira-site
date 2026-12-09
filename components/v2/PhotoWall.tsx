"use client";
import SectionHead from "./SectionHead";
import { ArrowUpRight } from "./Icon";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type Photo = { img: string; href: string; label: string; cta: string };

/** Velocidade do passeio automático (px por segundo). */
const SPEED = 30;
/** Depois que a pessoa mexe, espera isso (ms) antes de voltar a passar sozinha. */
const RESUME = 1800;
/** Cópias da faixa: começa na do meio para dar para girar para os dois lados sem fim. */
const COPIES = 3;
// A folga mantém a nitidez das fotos horizontais no recorte vertical.
const PHOTO_SIZES = "(max-width: 916px) 320px, (max-width: 1583px) 35vw, 550px";

/**
 * Galeria de fotos de bastidor logo depois do vídeo: rolagem infinita de lado.
 * Usa a rolagem nativa do navegador (no celular desliza com o dedo e embalo, como no iPhone),
 * passa sozinha devagar e, ao chegar no fim de uma cópia, volta para a do meio sem a pessoa perceber.
 * No computador: arraste com o mouse ou use a roda/trackpad; para quando o mouse entra.
 * A página não anda de lado: só a faixa se move. Cada foto leva ao trabalho dela.
 */
export default function PhotoWall({ photos }: { photos: Photo[] }) {
  const [hover, setHover] = useState<Photo | null>(null);
  const cur = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const st = useRef({ pos: 0, set: -1, until: 0, hover: false, drag: false, startX: 0, startLeft: 0, moved: 0 });

  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const s = st.current;
    let cachedPeriod = el.scrollWidth / COPIES;
    const put = (x: number) => { s.pos = x; s.set = Math.round(x); el.scrollLeft = s.set; };
    const wrap = () => {
      const p = cachedPeriod;
      if (p <= 0) return;
      if (el.scrollLeft < p * 0.5) put(el.scrollLeft + p);
      else if (el.scrollLeft > p * 1.5) put(el.scrollLeft - p);
    };
    put(cachedPeriod); // começa na cópia do meio

    const onScroll = () => {
      if (Math.abs(el.scrollLeft - s.set) > 1) { s.pos = el.scrollLeft; s.until = performance.now() + RESUME; } // foi a pessoa
      wrap();
    };
    const hold = () => { s.until = performance.now() + RESUME; };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("touchmove", hold, { passive: true });
    el.addEventListener("wheel", hold, { passive: true });

    let raf = 0, prev = performance.now(), inView = false, running = false;
    const tick = (t: number) => {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, (t - prev) / 1000);
      prev = t;
      if (!s.hover && !s.drag && t > s.until && cachedPeriod > 0) {
        s.pos += SPEED * dt;
        if (s.pos < cachedPeriod * 0.5) s.pos += cachedPeriod;
        else if (s.pos > cachedPeriod * 1.5) s.pos -= cachedPeriod;
        const next = Math.round(s.pos);
        if (next !== s.set) { s.set = next; el.scrollLeft = next; }
      }
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const shouldRun = inView && document.visibilityState === "visible";
      if (shouldRun === running) return;
      running = shouldRun;
      if (running) {
        prev = performance.now();
        if (!raf) raf = requestAnimationFrame(tick);
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }, { rootMargin: "100px 0px" });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);

    const updatePeriod = () => {
      const nextPeriod = el.scrollWidth / COPIES;
      if (nextPeriod <= 0 || nextPeriod === cachedPeriod) return;
      cachedPeriod = nextPeriod;
      put(cachedPeriod + (el.scrollLeft % cachedPeriod || 0));
    };
    const ro = new ResizeObserver(updatePeriod);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);

    return () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", sync);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("touchmove", hold);
      el.removeEventListener("wheel", hold);
    };
  }, []);

  // Arrastar com o mouse (no dedo a rolagem nativa já cuida).
  const down = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !view.current) return;
    Object.assign(st.current, { drag: true, startX: e.clientX, startLeft: view.current.scrollLeft, moved: 0 });
  };
  const drag = (e: React.PointerEvent) => {
    const s = st.current, el = view.current;
    if (el) { const c = cur.current; if (c) c.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; }
    if (!s.drag || !el) return;
    const dx = e.clientX - s.startX;
    s.moved = Math.max(s.moved, Math.abs(dx));
    el.scrollLeft = s.startLeft - dx;
  };
  const up = () => {
    const s = st.current;
    if (!s.drag) return;
    s.drag = false;
    s.until = performance.now() + RESUME;
    setTimeout(() => { s.moved = 0; }, 0);
  };

  return (
    <section className="v2-photos"
      onPointerMove={drag} onPointerUp={up}
      onPointerEnter={e => { if (e.pointerType === "mouse") st.current.hover = true; }}
      onPointerLeave={() => { setHover(null); st.current.hover = false; up(); }}>
      <SectionHead n="06" label="No set" aside="Deslize para o lado · toque numa foto para ver o trabalho" />
      <div ref={view} className="v2-photos-view" onPointerDown={down}
        onClickCapture={e => { if (st.current.moved > 6) { e.preventDefault(); e.stopPropagation(); } }}
        onDragStart={e => e.preventDefault()}>
        <div className="v2-photos-track">
          {Array.from({ length: COPIES }, (_, c) => photos.map((p, k) => {
            const copy = c !== 1;
            return (
              <Link
                key={`${c}-${k}`}
                href={p.href}
                className="v2-photo"
                draggable={false}
                aria-hidden={copy || undefined}
                tabIndex={copy ? -1 : undefined}
                onPointerEnter={() => setHover(p)}
                onFocus={() => setHover(p)}
              >
                <Image src={p.img} alt={copy ? "" : p.label} fill sizes={PHOTO_SIZES} fetchPriority="low" draggable={false} />
                <span className="v2-photo-cap v2-mono">{p.label}</span>
              </Link>
            );
          }))}
        </div>
      </div>
      <div ref={cur} className={`v2-cursor${hover ? " is-on" : ""}`} aria-hidden>
        <span>{hover?.cta ?? "Ver projeto"} <ArrowUpRight /></span>
        <small>{hover?.label}</small>
      </div>
    </section>
  );
}
