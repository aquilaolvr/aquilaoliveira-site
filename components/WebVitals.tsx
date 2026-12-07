"use client";
import { useReportWebVitals } from "next/web-vitals";

type W = Window & { gtag?: (...a: unknown[]) => void; clarity?: (...a: unknown[]) => void };

/**
 * Velocidade de quem visita de verdade (não do seu computador): LCP, CLS, INP, FCP e TTFB
 * de cada visita vão para o GA4 e para o Clarity, se estiverem ligados.
 */
export default function WebVitals() {
  useReportWebVitals(m => {
    const w = window as W;
    const value = Math.round(m.name === "CLS" ? m.value * 1000 : m.value);
    w.gtag?.("event", m.name, { value, metric_id: m.id, metric_rating: m.rating, non_interaction: true });
    w.clarity?.("set", `vitals_${m.name}`, m.rating);   // filtra gravações lentas no Clarity
  });
  return null;
}
