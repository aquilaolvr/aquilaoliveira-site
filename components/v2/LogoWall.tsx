"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { LogoMarca } from "@/lib/marcas";

// Substitui apenas os uploads antigos. Um novo arquivo aprovado no painel tem prioridade.
const artesOficiais = new Map([
  ["logo-mxfiaqqa-2me190.png", "governo-federal.svg"],
  ["logo-mxfiab5s-12m7be.png", "sony-music.png"],
  ["logo-mxfiavg0-tq2tgn.png", "chatgpt.svg"],
  ["logo-mxfib9f2-7bav06.png", "afropunk.webp"],
  ["logo-mxfibc7e-df09g0.png", "globo-com.svg"],
  ["logo-mxfib50d-95qk0u.png", "leroy-merlin.svg"],
  ["logo-mxfibgse-jetund.png", "petrobahia.png"],
  ["logo-mxficv1t-r0zcsg.png", "devassa.svg"],
  ["logo-mxfibru9-t76alh.png", "rede-bahia.svg"],
  ["logo-mxfic539-u07p4s.png", "ge.svg"],
  ["logo-mxfid07u-ldsu4f.png", "budweiser.png"],
  ["logo-mxfic2u3-1p5guj.png", "unex.svg"],
]);

function logoSrc(url: string) {
  const arquivo = url.split(/[?#]/, 1)[0].split("/").pop();
  const oficial = arquivo && artesOficiais.get(arquivo);
  return oficial ? `/marcas/${oficial}` : url;
}

export default function LogoWall({ logos, cor = false }: { logos: LogoMarca[]; cor?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  const id = useId();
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
      style={{ "--texto-claro": `url("#${id}-texto")`, "--ge-verde": `url("#${id}-ge")` } as React.CSSProperties}>
      {logos.map((m, i) => (
        <li key={m.nome} style={{ "--i": i } as React.CSSProperties}>
          {i === 0 && (
            <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
              <filter id={`${id}-texto`} colorInterpolationFilters="sRGB">
                {/* Clareia o preto e o azul-marinho das letras, sem cobrir as cores nem a transparência. */}
                <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -10 -10 -10 0 7" />
                <feComposite in2="SourceGraphic" operator="atop" />
              </filter>
              <filter id={`${id}-ge`}>
                <feFlood floodColor="#06aa48" />
                <feComposite in2="SourceAlpha" operator="in" />
              </filter>
            </svg>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc(m.logo_url)} alt={m.nome} title={m.nome} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
  );
}
