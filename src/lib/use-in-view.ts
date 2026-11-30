"use client";

import * as React from "react";

/**
 * Observador compartilhado: marca o elemento como "visto" uma única vez
 * (é o que dispara as animações .rv e .clip -> classe .in).
 */
type Cb = (visible: boolean) => void;
const callbacks = new WeakMap<Element, Cb>();
let shared: IntersectionObserver | null = null;

function getObserver() {
  if (!shared) {
    shared = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          callbacks.get(e.target)?.(true);
          shared!.unobserve(e.target);
          callbacks.delete(e.target);
        }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
  }
  return shared;
}

export function useInView<T extends Element>() {
  const ref = React.useRef<T>(null);
  const [inView, setInView] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = getObserver();
    callbacks.set(el, setInView);
    io.observe(el);
    return () => {
      io.unobserve(el);
      callbacks.delete(el);
    };
  }, [inView]);

  return [ref, inView] as const;
}

/** Visibilidade contínua (entra/sai) — usado para tocar/pausar vídeos e galerias. */
export function useVisible<T extends Element>(ref: React.RefObject<T | null>, threshold = 0.25) {
  const [visible, setVisible] = React.useState(false);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold]);
  return visible;
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
