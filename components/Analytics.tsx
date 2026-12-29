"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { flushTrackQueue, nextMilestones, track, trackPageMetric, type Milestone, type TrackEvents } from "@/lib/track";

/**
 * Pixels (Microsoft Clarity, Google Analytics 4, Meta) carregam na 1ª interação do visitante
 * OU após ~2,5 s em tempo ocioso (o que vier primeiro), sem travar o carregamento inicial
 * e sem perder visitas rápidas sem clique. Nunca carregam no /admin.
 */
// ID do projeto no Clarity (público: aparece no script de qualquer forma). A variável de ambiente, se existir, tem prioridade.
const CLARITY = process.env.NEXT_PUBLIC_CLARITY_ID || "zre5vx6pmu";
// ID da métrica do GA4 (também público); mesma regra do Clarity.
const GA4 = process.env.NEXT_PUBLIC_GA_ID || "G-374MC18X2V";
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
  flushTrackQueue();
}

export default function Analytics() {
  const path = usePathname();
  const prevPath = useRef<string | null>(null);

  // 1) Carrega os scripts na 1ª interação OU após 2,5 s ocioso.
  useEffect(() => {
    if (path?.startsWith("/admin") || !(CLARITY || GA4 || META)) return;
    const w = window as unknown as W & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.__pixels) {
      // Navegação SPA (Next.js): garante PageView no Meta Pixel (GA4/Clarity já observam history.pushState).
      if (META && prevPath.current && prevPath.current !== path) {
        try { (w.fbq as ((...a: unknown[]) => void) | undefined)?.("track", "PageView"); } catch { /* noop */ }
      }
      prevPath.current = path ?? null;
      return;
    }
    prevPath.current = path ?? null;
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    let idleTimer = 0;
    let idleCb = 0;
    const cleanup = () => {
      events.forEach(e => removeEventListener(e, go));
      if (idleTimer) window.clearTimeout(idleTimer);
      if (idleCb && w.cancelIdleCallback) w.cancelIdleCallback(idleCb);
    };
    const go = () => { cleanup(); loadAll(); };
    events.forEach(e => addEventListener(e, go, { once: true, passive: true }));
    idleTimer = window.setTimeout(() => {
      if (w.requestIdleCallback) idleCb = w.requestIdleCallback(go, { timeout: 1000 });
      else go();
    }, 2500);
    return cleanup;
  }, [path]);

  // 1b) Coleta própria (Supabase): visita da página + tempo ativo visível ao sair/trocar de rota.
  useEffect(() => {
    if (!path || path.startsWith("/admin")) return;
    trackPageMetric("pagina_ver", {}, path);
    let activeStart = document.visibilityState === "visible" ? performance.now() : 0;
    let accMs = 0;

    const flushTime = () => {
      if (activeStart) {
        accMs += performance.now() - activeStart;
        activeStart = 0;
      }
      const seg = Math.round(accMs / 1000);
      accMs = 0;
      if (seg >= 1) trackPageMetric("pagina_tempo", { segundos: seg }, path);
    };
    const onVis = () => {
      if (document.visibilityState === "hidden") flushTime();
      else activeStart = performance.now();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", flushTime);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", flushTime);
      flushTime();
    };
  }, [path]);

  // 2) Profundidade de rolagem por página (25 / 50 / 75 / 100%).
  useEffect(() => {
    if (!path || path.startsWith("/admin")) return;
    const sent = new Set<Milestone>();
    let raf = 0;
    const check = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max <= 0 ? 1 : (window.scrollY + window.innerHeight) / doc.scrollHeight;
      for (const marco of nextMilestones(ratio, sent)) {
        sent.add(marco);
        track("scroll_profundidade", { pagina: path, marco });
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [path]);

  // 3) Cliques delegados para links em Server Components (data-track-nav / data-track-proj).
  useEffect(() => {
    if (!path || path.startsWith("/admin")) return;
    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-track-nav],[data-track-proj]");
      if (!target) return;
      if (target.dataset.trackProj) {
        const origem = (target.dataset.trackOrig || "galeria") as TrackEvents["projeto_clique"]["origem"];
        track("projeto_clique", { slug: target.dataset.trackProj, origem });
      } else if (target.dataset.trackNav) {
        const local = target.dataset.trackNav as TrackEvents["navegacao_clique"]["local"];
        const destino = target.dataset.trackDest || target.getAttribute("href") || "";
        track("navegacao_clique", { destino, local });
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [path]);

  return null;
}
