"use client";

import { P, SET } from "@/data/projetos";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { img } from "../media";
import { TransitionLink } from "../page-transition";
import { Reveal } from "../reveal";

/** Faixa "Em cena": fotos de set rolando sem parar; cada uma leva a um projeto. */
export function OnSet() {
  const { t } = useI18n();
  const shots = SET.map((it, i) => {
    const p = P.find((x) => x.id === it.to);
    return {
      key: i,
      href: p ? `/projeto/${p.id}/` : `/#${it.to}`,
      label: p ? p.t : it.label ?? "",
      img: it.img,
      size: i % 3 === 1 ? "tall" : i % 3 === 2 ? "wide" : "",
    };
  });

  return (
    <section className="strip" aria-label={t("onset")}>
      <Reveal className="sec-head">
        <span className="cap">{t("onset")}</span>
        <span className="cap mute">{t("onsetHint")}</span>
      </Reveal>
      <div className="strip-view">
        <div className="strip-track">
          {/* a lista aparece duas vezes para o loop não ter emenda */}
          {[0, 1].map((copy) =>
            shots.map((s) => (
              <TransitionLink
                key={`${copy}-${s.key}`}
                href={s.href}
                className={cn("shot", s.size)}
                data-hover
                aria-hidden={copy === 1 || undefined}
                tabIndex={copy === 1 ? -1 : undefined}
              >
                <i style={{ backgroundImage: `url(${img(s.img)})` }} />
                <span className="cap">{s.label}</span>
              </TransitionLink>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
