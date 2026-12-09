"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { canOptimize } from "@/lib/media";

/** Carrossel do Instagram (ou várias fotos de um trabalho) passando sozinho, como um GIF, com fusão suave. */
export default function Slides({ imgs, every = 1800, run = true, alt = "", eager = true, sizes = "100vw" }: {
  imgs: string[]; every?: number; run?: boolean; alt?: string; eager?: boolean; sizes?: string;
}) {
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(false);
  const [loadedAll, setLoadedAll] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || imgs.length < 2) return;
    let inView = false;
    const sync = () => {
      const active = inView && document.visibilityState === "visible";
      setVisible(active);
      if (inView) setLoadedAll(true);
    };
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    }, { rootMargin: "200px 0px" });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [imgs.length]);

  useEffect(() => {
    if (!run || !visible || imgs.length < 2) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI(n => (n + 1) % imgs.length), every);
    return () => clearInterval(t);
  }, [run, visible, imgs.length, every]);

  const showAll = loadedAll && (run || i > 0);
  const list = showAll ? imgs : imgs.slice(0, 1);

  return (
    <div ref={root} className="v2-slides">
      {list.map((src, k) => (
        <Image key={src} src={src} alt={k === 0 ? alt : ""} className={k === i ? "is-on" : ""}
          fill sizes={sizes} loading={eager && k === 0 ? "eager" : "lazy"} unoptimized={!canOptimize(src)} />
      ))}
    </div>
  );
}
