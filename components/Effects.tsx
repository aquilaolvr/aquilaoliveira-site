"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Animações globais: revelar na rolagem, tocar vídeos visíveis, contar números e barra de progresso. */
export default function Effects() {
  const path = usePathname();
  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    const revealEls = document.querySelectorAll(".rv:not(.in),.clip:not(.in)");
    if (revealEls.length) {
      const reveal = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); }
      }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      revealEls.forEach(el => reveal.observe(el));
      observers.push(reveal);
    }

    const vidEls = document.querySelectorAll("video[data-autoplay]");
    if (vidEls.length) {
      const vids = new IntersectionObserver(es => es.forEach(e => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
      }), { threshold: 0.25 });
      vidEls.forEach(v => vids.observe(v));
      observers.push(vids);
    }

    const countEls = document.querySelectorAll("[data-count]");
    if (countEls.length) {
      const fmt = (n: number) => n >= 1e6 ? new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n / 1e6) + " mi" : new Intl.NumberFormat("pt-BR").format(n);
      const counts = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return; counts.unobserve(e.target);
        const el = e.target as HTMLElement, end = Number(el.dataset.count), t0 = performance.now();
        const step = (now: number) => { const k = Math.min(1, (now - t0) / 1400); el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      }), { threshold: 0.5 });
      countEls.forEach(el => counts.observe(el));
      observers.push(counts);
    }

    const bgGroupEls = document.querySelectorAll("[data-bg-group]");
    if (bgGroupEls.length) {
      const groups = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.querySelectorAll<HTMLElement>("[data-bg]").forEach(el => { el.style.backgroundImage = `url(${JSON.stringify(el.dataset.bg)})`; el.removeAttribute("data-bg"); });
        groups.unobserve(e.target);
      }), { rootMargin: "600px 0px" });
      bgGroupEls.forEach(g => groups.observe(g));
      observers.push(groups);
    }

    const bgEls = Array.from(document.querySelectorAll("[data-bg]")).filter(el => !el.closest("[data-bg-group]"));
    if (bgEls.length) {
      const lazy = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        el.style.backgroundImage = `url(${JSON.stringify(el.dataset.bg)})`; el.removeAttribute("data-bg"); lazy.unobserve(el);
      }), { rootMargin: "600px 200%" });
      bgEls.forEach(el => lazy.observe(el));
      observers.push(lazy);
    }

    return () => { observers.forEach(o => o.disconnect()); };
  }, [path]);

  useEffect(() => {
    const bar = document.getElementById("progress");
    if (!bar) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
