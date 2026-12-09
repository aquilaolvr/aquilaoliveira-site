"use client";
import { useEffect, useRef, useState } from "react";
import type { LogoMarca } from "@/lib/marcas";

/** Faixa de logos: brancos, ganham cor no mouse e surgem crescendo, um depois do outro, ao entrar na tela. */
export default function LogoWall({ logos, cor = false }: { logos: LogoMarca[]; cor?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  const [anim, setAnim] = useState(false);   // sem JavaScript os logos aparecem direto
  const [dentro, setDentro] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    setAnim(true);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setDentro(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <ul ref={ref} className={`v2-logos${cor ? " cor" : ""}${anim ? " anim" : ""}${dentro ? " in" : ""}`}>
      {logos.map((m, i) => (
        <li key={m.nome} style={{ "--i": i } as React.CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.logo_url} alt={m.nome} title={m.nome} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
  );
}
