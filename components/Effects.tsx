"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Animações globais: revelar na rolagem, tocar vídeos visíveis, contar números, barra de progresso e cursor. */
export default function Effects() {
  const path = usePathname();
  useEffect(() => {
    const reveal = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(".rv:not(.in),.clip:not(.in)").forEach(el => reveal.observe(el));

    const vids = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
    }), { threshold: 0.25 });
    document.querySelectorAll("video[data-autoplay]").forEach(v => vids.observe(v));

    const fmt = (n: number) => n >= 1e6 ? new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n / 1e6) + " mi" : new Intl.NumberFormat("pt-BR").format(n);
    const counts = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; counts.unobserve(e.target);
      const el = e.target as HTMLElement, end = Number(el.dataset.count), t0 = performance.now();
      const step = (now: number) => { const k = Math.min(1, (now - t0) / 1400); el.textContent = fmt(Math.round(end * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: 0.5 });
    document.querySelectorAll("[data-count]").forEach(el => counts.observe(el));

    // Imagens de fundo (data-bg) só carregam quando chegam perto da tela.
    const lazy = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target as HTMLElement;
      el.style.backgroundImage = `url(${JSON.stringify(el.dataset.bg)})`; el.removeAttribute("data-bg"); lazy.unobserve(el);
    }), { rootMargin: "600px 200%" });
    // Faixas que deslizam (ex.: "Em cena") cortam o que está fora delas: carregam todas as fotos juntas.
    const groups = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.querySelectorAll<HTMLElement>("[data-bg]").forEach(el => { el.style.backgroundImage = `url(${JSON.stringify(el.dataset.bg)})`; el.removeAttribute("data-bg"); });
      groups.unobserve(e.target);
    }), { rootMargin: "600px 0px" });
    document.querySelectorAll("[data-bg-group]").forEach(g => groups.observe(g));
    document.querySelectorAll("[data-bg]").forEach(el => { if (!el.closest("[data-bg-group]")) lazy.observe(el); });

    return () => { reveal.disconnect(); vids.disconnect(); counts.disconnect(); lazy.disconnect(); groups.disconnect(); };
  }, [path]);

  useEffect(() => {
    const bar = document.getElementById("progress");
    const cur = document.getElementById("cursor");
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    };
    const onMove = (e: MouseEvent) => {
      if (!cur) return;
      cur.style.setProperty("--pos", `translate(${e.clientX}px,${e.clientY}px)`);
      cur.classList.toggle("on", !!(e.target as HTMLElement).closest?.("[data-hover]"));
    };
    addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mousemove", onMove);
    return () => { removeEventListener("scroll", onScroll); document.removeEventListener("mousemove", onMove); };
  }, []);
  return null;
}
