"use client";

import { FORMACAO, TRAJ } from "@/data/projetos";
import type { Dict } from "@/data/textos";
import { useI18n } from "@/lib/i18n";
import { Media } from "../media";
import { Reveal } from "../reveal";

const PRATICA: { n: string; t: keyof Dict; p: keyof Dict; items: (keyof Dict)[] }[] = [
  { n: "01", t: "v1t", p: "v1p", items: ["v1a", "v1b", "v1c"] },
  { n: "02", t: "v2t", p: "v2p", items: ["v2a", "v2b", "v2c"] },
  { n: "03", t: "v3t", p: "v3p", items: ["v3a", "v3b", "v3c"] },
];

export function About() {
  const { t, tx } = useI18n();
  return (
    <section className="vert" id="sobre">
      <Reveal as="span" className="cap">{t("about")}</Reveal>
      <div className="about">
        <Media imgs={["retrato"]} bp="50% 22%" dir="r" />
        <div>
          <Reveal as="p" className="about-txt">{t("aboutTxt")}</Reveal>
          <div className="about-body">
            <Reveal as="p">{t("aboutP1")}</Reveal>
            <Reveal as="p">{t("aboutP2")}</Reveal>
            <Reveal as="p">{t("aboutP3")}</Reveal>
          </div>
          <span className="cap traj-h">{t("traj")}</span>
          <ul className="traj">
            {TRAJ.map((x) => (
              <Reveal as="li" key={x.y}>
                <span className="cap mute">{x.y}</span>
                <p>{tx(x)}</p>
              </Reveal>
            ))}
          </ul>
          <span className="cap traj-h">{t("form")}</span>
          <Reveal as="p" className="form">{tx(FORMACAO)}</Reveal>
        </div>
      </div>

      <Reveal as="span" className="cap">{t("practice")}</Reveal>
      <div className="vert-grid">
        {PRATICA.map((v, i) => (
          <Reveal key={v.n} className="vert-col" delay={i * 0.12}>
            <span className="cap mute">{v.n}</span>
            <h4>{t(v.t)}</h4>
            <p>{t(v.p)}</p>
            <ul className="cap mute">
              {v.items.map((k) => (
                <li key={k}>{t(k)}</li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
