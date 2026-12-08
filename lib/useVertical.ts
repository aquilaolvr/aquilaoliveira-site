"use client";
import { useSyncExternalStore } from "react";

const Q = "(orientation: portrait)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(Q);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * Tela em pé (celular) → true; deitada (computador, tablet ou celular de lado) → false.
 * No servidor ainda não se sabe: null (quem usa decide o que mostrar até a tela responder).
 */
export function useVertical(): boolean | null {
  return useSyncExternalStore(subscribe, () => window.matchMedia(Q).matches, () => null);
}
