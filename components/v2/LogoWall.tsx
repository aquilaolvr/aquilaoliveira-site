"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { LogoMarca } from "@/lib/marcas";

/** Faixa de logos: brancos, ganham cor no mouse e surgem crescendo, um depois do outro, ao entrar na tela. */
export default function LogoWall({ logos, cor = false }: { logos: LogoMarca[]; cor?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  const filterId = useId();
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
    <ul ref={ref} className={`v2-logos${cor ? " cor" : ""}${anim ? " anim" : ""}${dentro ? " in" : ""}`}
      style={{ "--gov-filter": `url("#${filterId}")` } as React.CSSProperties}>
      {logos.map((m, i) => (
        <li key={m.nome} style={{ "--i": i } as React.CSSProperties}>
          {m.nome === "Governo Federal" && (
            <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
              <filter id={filterId} colorInterpolationFilters="sRGB">
                {/* Sobrepõe branco apenas ao preto, preservando as cores e o alfa do PNG. */}
                <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -2 -2 -2 0 1" />
                <feComposite in2="SourceGraphic" operator="atop" />
              </filter>
            </svg>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.logo_url} alt={m.nome} title={m.nome} loading="lazy" decoding="async" />
          {m.nome === "Petrobahia" && <PetrobahiaColors src={m.logo_url} />}
        </li>
      ))}
    </ul>
  );
}

/** A máscara segue o PNG de 30 anos. Só o símbolo recebe as duas cores da marca. */
function PetrobahiaColors({ src }: { src: string }) {
  const id = useId();
  return (
    <svg className="v2-petrobahia" viewBox="0 0 481 200" aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="481" height="200" style={{ maskType: "alpha" }}>
        <image href={src} width="481" height="200" />
      </mask>
      <g mask={`url(#${id})`}>
        <path fill="#41ab34" d="M30 0H175V155H30Z" />
        <path fill="#fecd0d" d="M30 0H175V67L145 89H98L71 75L60 64Q50 54 39 69H30Z" />
      </g>
    </svg>
  );
}
