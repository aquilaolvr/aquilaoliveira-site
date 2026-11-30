"use client";

import { LOGOS } from "@/data/projetos";
import { useI18n } from "@/lib/i18n";
import { Reveal } from "../reveal";

export function Clients() {
  const { t } = useI18n();
  return (
    <section className="clients">
      <Reveal as="span" className="cap mute">{t("clients")}</Reveal>
      <div className="marquee">
        <div className="marquee-track">
          {[0, 1].map((copy) =>
            LOGOS.map((n) => (
              <span key={`${copy}-${n}`} aria-hidden={copy === 1 || undefined}>
                {n}
              </span>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
