"use client";

import * as React from "react";

import type { Lang, Metric, Project, Resultados } from "@/data/projetos";
import { locale, useI18n } from "@/lib/i18n";
import { Reveal } from "./reveal";

/* Resultados
   Automático: public/data/resultados.json (gerado todo dia pelo GitHub a partir do YouTube).
   Manual: campo "resultados" do projeto em src/data/projetos.ts (tem prioridade). */

type Auto = Resultados & { atualizado?: string };

const METRICS: [Metric, { pt: string; en: string }][] = [
  ["views", { pt: "Views", en: "Views" }],
  ["alcance", { pt: "Alcance", en: "Reach" }],
  ["impressoes", { pt: "Impressões", en: "Impressions" }],
  ["publico", { pt: "Público", en: "Audience" }],
  ["curtidas", { pt: "Curtidas", en: "Likes" }],
  ["comentarios", { pt: "Comentários", en: "Comments" }],
  ["compartilhamentos", { pt: "Compartilhamentos", en: "Shares" }],
  ["salvamentos", { pt: "Salvamentos", en: "Saves" }],
];

const fmt = (n: number, lang: Lang) =>
  n >= 1e6
    ? new Intl.NumberFormat(locale(lang), { maximumFractionDigits: 1 }).format(n / 1e6) + (lang === "pt" ? " mi" : "M")
    : new Intl.NumberFormat(locale(lang)).format(n);

// um único download do JSON por visita
let cache: Promise<Record<string, Auto>> | null = null;
const loadAuto = () =>
  (cache ??= fetch("/data/resultados.json", { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { projetos?: Record<string, Auto> } | null) => j?.projetos ?? {})
    .catch((): Record<string, Auto> => ({})));

/** Número que conta do zero quando aparece. */
function CountUp({ value }: { value: number }) {
  const { lang } = useI18n();
  const ref = React.useRef<HTMLElement>(null);
  const [shown, setShown] = React.useState(value);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / 1400);
          setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
          if (k < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.5 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return <b ref={ref}>{fmt(shown, lang)}</b>;
}

export function Results({ p }: { p: Project }) {
  const { t, lang } = useI18n();
  const [auto, setAuto] = React.useState<Auto>({});

  React.useEffect(() => {
    let alive = true;
    loadAuto().then((all) => alive && setAuto(all[p.id] || {}));
    return () => {
      alive = false;
    };
  }, [p.id]);

  const man = p.resultados || {};
  const rows = METRICS.flatMap(([k, label]) => {
    const v = man[k] ?? auto[k];
    return v != null && !Number.isNaN(Number(v)) ? [{ k, label: label[lang], v: Number(v) }] : [];
  });
  if (!rows.length) return null;

  const autoUsed = rows.some((r) => man[r.k] == null);
  const src = [man.fonte, autoUsed ? auto.fonte : ""].filter(Boolean).join(" · ");
  const when = auto.atualizado
    ? ` · ${t("updated")} ${new Date(auto.atualizado).toLocaleDateString(locale(lang))}`
    : "";

  return (
    <section className="results">
      <Reveal as="span" className="cap">{t("results")}</Reveal>
      <div className="res-grid">
        {rows.map((r) => (
          <Reveal key={r.k} className="res">
            <CountUp value={r.v} />
            <span className="cap mute">{r.label}</span>
          </Reveal>
        ))}
      </div>
      {(src || when) && (
        <Reveal as="p" className="cap mute res-src">
          {t("source")}: {src}
          {when}
        </Reveal>
      )}
    </section>
  );
}
