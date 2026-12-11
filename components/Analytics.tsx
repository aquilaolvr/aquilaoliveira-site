"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Pixels (Microsoft Clarity, Google Analytics 4, Meta) só carregam depois da 1ª interação
 * da pessoa (toque, clique, rolagem ou tecla). Assim não pesam no carregamento da página.
 * Nunca carregam no /admin. Cada um só liga se a variável de ambiente existir.
 */
// ID do projeto no Clarity (público: aparece no script de qualquer forma). A variável de ambiente, se existir, tem prioridade.
const CLARITY = process.env.NEXT_PUBLIC_CLARITY_ID || "zre5vx6pmu";
const GA4 = process.env.NEXT_PUBLIC_GA_ID;
const META = process.env.NEXT_PUBLIC_META_PIXEL_ID;

type W = Window & Record<string, unknown>;

function addScript(src: string) {
  const s = document.createElement("script");
  s.async = true; s.src = src;
  document.head.appendChild(s);
}

function loadAll() {
  const w = window as unknown as W;
  if (w.__pixels) return;
  w.__pixels = true;
  if (CLARITY) {
    w.clarity = w.clarity || function (...a: unknown[]) { ((w.clarity as { q?: unknown[] }).q ||= []).push(a); };
    addScript(`https://www.clarity.ms/tag/${CLARITY}`);
  }
  if (GA4) {
    w.dataLayer = (w.dataLayer as unknown[]) || [];
    w.gtag = function () { (w.dataLayer as unknown[]).push(arguments); };
    (w.gtag as (...a: unknown[]) => void)("js", new Date());
    (w.gtag as (...a: unknown[]) => void)("config", GA4);
    addScript(`https://www.googletagmanager.com/gtag/js?id=${GA4}`);
  }
  if (META) {
    const f = function (...a: unknown[]) { (f as unknown as { q: unknown[] }).q.push(a); } as unknown as { q: unknown[] };
    f.q = [];
    w.fbq = w.fbq || f;
    (w.fbq as (...a: unknown[]) => void)("init", META);
    (w.fbq as (...a: unknown[]) => void)("track", "PageView");
    addScript("https://connect.facebook.net/en_US/fbevents.js");
  }
}

export default function Analytics() {
  const path = usePathname();
  useEffect(() => {
    if (path?.startsWith("/admin") || !(CLARITY || GA4 || META)) return;
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    const go = () => { events.forEach(e => removeEventListener(e, go)); loadAll(); };
    events.forEach(e => addEventListener(e, go, { once: true, passive: true }));
    return () => events.forEach(e => removeEventListener(e, go));
  }, [path]);
  return null;
}
