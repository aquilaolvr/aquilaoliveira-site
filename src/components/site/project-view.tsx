"use client";

import { CATS, P, SUBS, type Project } from "@/data/projetos";
import { useI18n } from "@/lib/i18n";
import { Media, VideoThumb } from "./media";
import { TransitionLink } from "./page-transition";
import { Results } from "./results";
import { Reveal } from "./reveal";

export function ProjectView({ id }: { id: string }) {
  const { t, tx } = useI18n();
  const idx = Math.max(0, P.findIndex((x) => x.id === id));
  const p: Project = P[idx];
  const nx = P[(idx + 1) % P.length];
  const stills = p.stills.filter((n) => n !== p.img);
  const embed = p.video
    ? `https://www.youtube-nocookie.com/embed/${p.video}?rel=0`
    : p.vimeo
      ? `https://player.vimeo.com/video/${p.vimeo}`
      : "";

  return (
    <>
      <section className="p-head">
        <Reveal as="span" className="cap">
          {p.n} · {tx(CATS[p.cat])}
        </Reveal>
        <Reveal as="h1">{p.t}</Reveal>
      </section>

      <section className="p-hero">
        {p.clip ? (
          <VideoThumb clip={p.clip} poster={p.img} label={false} />
        ) : (
          <Media imgs={[p.img, ...p.stills.filter((n) => n !== p.img)]} bp={p.bp} />
        )}
      </section>

      <section className="ficha">
        <Reveal><span className="cap mute">{t("client")}</span><p>{p.client}</p></Reveal>
        <Reveal><span className="cap mute">{t("group")}</span><p>{tx(SUBS[p.sub])}</p></Reveal>
        <Reveal><span className="cap mute">{t("role")}</span><p>{tx(p.role)}</p></Reveal>
        <Reveal><span className="cap mute">{t("year")}</span><p>{p.y || "—"}</p></Reveal>
      </section>

      <Results p={p} />

      <section className="p-body">
        <Reveal as="p" className="lead">{tx(p.role)}</Reveal>
        {embed && (
          <Reveal className="video">
            <iframe
              src={embed}
              title={p.t}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              loading="lazy"
            />
          </Reveal>
        )}
        {stills.length > 0 && (
          <div className="stills">
            {stills.map((n, i) => (
              <Media key={n} imgs={[n]} bp="50% 40%" dir={i % 2 ? "r" : "l"} />
            ))}
          </div>
        )}
        {!embed && !stills.length && <Reveal as="p" className="soon cap mute">{t("soon")}</Reveal>}
      </section>

      <TransitionLink className="next" href={`/projeto/${nx.id}/`} data-hover>
        <span className="cap mute">
          {t("next")} · {nx.n}
        </span>
        <h2>{nx.t}</h2>
      </TransitionLink>
    </>
  );
}
