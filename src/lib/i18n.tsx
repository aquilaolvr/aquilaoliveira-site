"use client";

import * as React from "react";
import { TEXTOS, type Dict } from "@/data/textos";
import type { Lang, Txt } from "@/data/projetos";

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: keyof Dict) => string;
  /** Escolhe o idioma certo de um objeto { pt, en } */
  tx: (v: Txt) => string;
};

const I18nContext = React.createContext<Ctx | null>(null);
const KEY = "ao-lang";

/* Idioma salvo no navegador, lido via useSyncExternalStore:
   o HTML estático sai em PT e o idioma salvo entra logo na hidratação. */
const listeners = new Set<() => void>();
let memory: Lang | null = null; // se o localStorage estiver bloqueado
function readLang(): Lang {
  if (memory) return memory;
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "pt";
  } catch {
    return "pt";
  }
}
function writeLang(l: Lang) {
  memory = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {}
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const lang = React.useSyncExternalStore(subscribe, readLang, () => "pt" as Lang);

  React.useEffect(() => {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
  }, [lang]);

  const value = React.useMemo<Ctx>(
    () => ({
      lang,
      setLang: writeLang,
      t: (k) => TEXTOS[lang][k],
      tx: (v) => v[lang],
    }),
    [lang]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = React.useContext(I18nContext);
  if (!ctx) throw new Error("useI18n precisa estar dentro de <I18nProvider>");
  return ctx;
}

export const locale = (lang: Lang) => (lang === "pt" ? "pt-BR" : "en-US");
