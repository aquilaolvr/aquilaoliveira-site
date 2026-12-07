"use client";
import { useEffect, useState } from "react";

/** Carrossel do Instagram (ou várias fotos de um trabalho) passando sozinho, como um GIF, com fusão suave. */
export default function Slides({ imgs, every = 1800, run = true, alt = "" }: { imgs: string[]; every?: number; run?: boolean; alt?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!run || imgs.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI(n => (n + 1) % imgs.length), every);
    return () => clearInterval(t);
  }, [run, imgs.length, every]);
  return (
    <div className="v2-slides">
      {imgs.map((src, k) => (
        <img key={src} src={src} alt={k === 0 ? alt : ""} className={k === i ? "is-on" : ""} loading={k === 0 ? "eager" : "lazy"} decoding="async" />
      ))}
    </div>
  );
}
