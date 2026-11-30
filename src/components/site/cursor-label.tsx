"use client";

import * as React from "react";

import { useI18n } from "@/lib/i18n";

/** Bolinha "Ver projeto" que segue o mouse sobre elementos com [data-hover]. */
export function CursorLabel() {
  const { t } = useI18n();
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const move = (e: MouseEvent) => {
      el.style.setProperty("--pos", `translate(${e.clientX}px,${e.clientY}px)`);
      el.classList.toggle("on", !!(e.target as Element | null)?.closest?.("[data-hover]"));
    };
    const leave = () => el.classList.remove("on");
    document.addEventListener("mousemove", move);
    document.documentElement.addEventListener("mouseleave", leave);
    return () => {
      document.removeEventListener("mousemove", move);
      document.documentElement.removeEventListener("mouseleave", leave);
    };
  }, []);

  return (
    <div ref={ref} className="cursor-label cap" aria-hidden>
      {t("view")}
    </div>
  );
}
