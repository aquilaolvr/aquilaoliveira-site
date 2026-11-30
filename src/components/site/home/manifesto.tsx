"use client";

import * as React from "react";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Frase que acende palavra por palavra enquanto a seção fica presa na tela. */
export function Manifesto() {
  const { t } = useI18n();
  const ref = React.useRef<HTMLElement>(null);
  const words = t("manifesto").split(" ");
  const [lit, setLit] = React.useState(0);

  React.useEffect(() => {
    const total = words.length;
    let raf = 0;
    const update = () => {
      raf = 0;
      const sec = ref.current;
      if (!sec) return;
      const r = sec.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (-r.top / (r.height - window.innerHeight)) * 1.15));
      let n = 0;
      for (let i = 0; i < total; i++) if (prog > ((i + 0.5) / total) * 0.95) n = i + 1;
      if (prog >= 1) n = total;
      setLit(n);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [words.length]);

  return (
    <section className="manifesto" ref={ref}>
      <div className="stick">
        <span className="label cap mute">Manifesto</span>
        <p>
          {words.map((w, i) => (
            <React.Fragment key={i}>
              <span className={cn("w", i >= words.length - 3 && "hl", i < lit && "on")}>{w}</span>{" "}
            </React.Fragment>
          ))}
        </p>
      </div>
    </section>
  );
}
