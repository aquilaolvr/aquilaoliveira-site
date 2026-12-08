"use client";
import { useEffect, useState } from "react";

/** Vídeo mudo em loop numa "memória" da página Projetos: só no computador, sem redução de movimento, e só quando as memórias já apareceram. */
export default function MemClip({ src }: { src: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(min-width: 821px) and (hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const t = window.setTimeout(() => setOn(true), 3000);
    return () => window.clearTimeout(t);
  }, []);
  if (!on) return null;
  return <video src={src} muted loop playsInline autoPlay preload="none" aria-hidden />;
}
