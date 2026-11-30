"use client";

import * as React from "react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CATS, P, type Cat } from "@/data/projetos";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ProjectCard } from "./project-card";
import { Reveal } from "./reveal";

type Filter = "todos" | Cat;
const KEYS = Object.keys(CATS) as Filter[];

export function WorksGrid() {
  const { t, tx } = useI18n();
  const [filter, setFilter] = React.useState<Filter>("todos");
  const [shown, setShown] = React.useState<Filter>("todos");
  const [out, setOut] = React.useState(false);

  // troca com fade: some, troca a lista, aparece
  const choose = (f: Filter) => {
    if (!f || f === filter) return;
    setFilter(f);
    setOut(true);
    setTimeout(() => {
      setShown(f);
      setOut(false);
    }, 420);
  };

  const list = shown === "todos" ? P : P.filter((p) => p.cat === shown);

  return (
    <>
      <section className="works-top">
        <Reveal as="h1">{t("works")}</Reveal>
        <Reveal as="p" className="stats cap mute">
          {t("stats").replace("{n}", String(P.length))}
        </Reveal>
        <Reveal>
          <ToggleGroup
            type="single"
            value={filter}
            onValueChange={(v) => choose(v as Filter)}
            className="filters"
            aria-label={t("category")}
          >
            {KEYS.map((k) => (
              <ToggleGroupItem key={k} value={k}>
                {tx(CATS[k])}
                <sup>{k === "todos" ? P.length : P.filter((p) => p.cat === k).length}</sup>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Reveal>
      </section>

      <section className={cn("works-grid", out && "out")}>
        {list.length ? (
          <div className="grid3" key={shown}>
            {list.map((p, i) => (
              <ProjectCard key={p.id} p={p} index={i} />
            ))}
          </div>
        ) : (
          <p className="empty">{t("empty")}</p>
        )}
      </section>
    </>
  );
}
