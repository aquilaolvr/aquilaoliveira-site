"use client";

import { SUBS, type Project } from "@/data/projetos";
import { useI18n } from "@/lib/i18n";
import { Media, VideoThumb } from "./media";
import { TransitionLink } from "./page-transition";
import { Reveal } from "./reveal";

export function ProjectCard({ p, index = 0 }: { p: Project; index?: number }) {
  const { tx } = useI18n();
  return (
    <TransitionLink className="card" href={`/projeto/${p.id}/`} data-hover>
      {p.clip ? (
        <VideoThumb clip={p.clip} poster={p.img} />
      ) : (
        <Media imgs={[p.img]} bp={p.bp} dir={index % 2 ? "r" : "l"} />
      )}
      <Reveal className="meta">
        <h3>{p.t}</h3>
        <span className="cap mute">{p.n}</span>
      </Reveal>
      <Reveal className="sub cap mute">{[p.client, tx(SUBS[p.sub]), p.y].filter(Boolean).join(" · ")}</Reveal>
    </TransitionLink>
  );
}
