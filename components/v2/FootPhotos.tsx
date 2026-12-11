"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { canOptimize } from "@/lib/media";

const MAX_FOOT_PHOTOS = 12;

/** Fundo do contato: as mesmas fotos da galeria passando bem devagar, com opacidade baixa. */
export default function FootPhotos({ imgs }: { imgs: string[] }) {
  const host = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || !("IntersectionObserver" in window)) {
      setShow(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setShow(true);
      io.disconnect();
    }, { rootMargin: "350px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!imgs.length) return null;
  const list = imgs.slice(0, MAX_FOOT_PHOTOS);
  // Mantém a mesma velocidade visual da faixa original (48 fotos em 120 s ≈ 2,5 s por foto).
  const duration = `${Math.max(24, Math.round(list.length * 2.5))}s`;

  return (
    <div ref={host} className="v2-foot-bg" aria-hidden>
      {show && (
        <div className="v2-foot-track" style={{ animationDuration: duration }}>
          {[...list, ...list].map((src, k) => (
            <Image key={k} src={src} alt="" width={240} height={320} sizes="240px" fetchPriority="low"
              unoptimized={!canOptimize(src)} />
          ))}
        </div>
      )}
    </div>
  );
}
