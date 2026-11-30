"use client";

import { P } from "@/data/projetos";
import { useI18n } from "@/lib/i18n";
import { TransitionLink } from "../page-transition";
import { ProjectCard } from "../project-card";
import { Reveal } from "../reveal";

export function Featured() {
  const { t } = useI18n();
  return (
    <section className="feat">
      <Reveal className="sec-head">
        <span className="cap">{t("selected")}</span>
        <span className="cap mute">2022 — 2026</span>
      </Reveal>
      <div className="grid3">
        {P.filter((p) => p.feat).map((p, i) => (
          <ProjectCard key={p.id} p={p} index={i} />
        ))}
      </div>
      <Reveal>
        <TransitionLink href="/trabalhos/" className="all-link grad-line cap">
          {t("allWorks")}
        </TransitionLink>
      </Reveal>
    </section>
  );
}
