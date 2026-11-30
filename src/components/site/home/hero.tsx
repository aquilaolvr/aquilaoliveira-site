"use client";

import * as React from "react";

import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { img } from "../media";
import { TransitionLink } from "../page-transition";

/** Capa cinemascope + nome que sobe linha a linha. */
export function Hero() {
  const { t } = useI18n();
  const [go, setGo] = React.useState(false);

  React.useEffect(() => {
    // dois frames para o navegador pintar o estado inicial antes de animar
    let b = 0;
    const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setGo(true))));
    return () => {
      cancelAnimationFrame(a);
      cancelAnimationFrame(b);
    };
  }, []);

  return (
    <section className={cn("hero", go && "go")}>
      <TransitionLink
        href="/projeto/delacruz/"
        className="ph im kb-l"
        data-hover
        aria-label={t("view")}
        style={{ "--bp": "50% 34%" } as React.CSSProperties}
      >
        <i className="sl on" style={{ backgroundImage: `url(${img("hero-home")})` }} />
      </TransitionLink>
      <div className="hero-txt">
        <h1>
          <span className="ln"><span>Áquila</span></span>
          <span className="ln"><span>Oliveira</span></span>
        </h1>
        <div className="roles cap">
          <span>{t("r1")}</span>
          <span>{t("r2")}</span>
          <span>{t("r3")}</span>
        </div>
      </div>
      <span className="scrollcue cap mute">{t("scroll")}</span>
    </section>
  );
}
