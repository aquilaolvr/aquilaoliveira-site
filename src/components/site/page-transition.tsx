"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { cn } from "@/lib/utils";

/**
 * Transição "fade to black" entre páginas: escurece, troca a rota,
 * posiciona a rolagem (topo ou âncora) e clareia.
 */
type Ctx = { navigate: (href: string) => void };
const TransitionContext = React.createContext<Ctx>({ navigate: () => {} });

const FADE_MS = 500;
const norm = (p: string) => p.replace(/\/+$/, "") || "/";

function scrollToHash(hash: string) {
  const el = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  window.scrollTo({ top: el ? el.getBoundingClientRect().top + window.scrollY : 0, behavior: "instant" });
}

export function PageTransition({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [dark, setDark] = React.useState(false);
  const pending = React.useRef<string | null>(null);
  const safety = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  const reveal = React.useCallback(() => {
    clearTimeout(safety.current);
    setTimeout(() => setDark(false), 60);
  }, []);

  const navigate = React.useCallback(
    (href: string) => {
      const url = new URL(href, window.location.href);
      const samePage = norm(url.pathname) === norm(window.location.pathname);
      setDark(true);
      // nunca deixa a tela preta presa, aconteça o que acontecer
      safety.current = setTimeout(() => setDark(false), 3000);

      setTimeout(() => {
        if (samePage) {
          if (url.hash !== window.location.hash) window.history.pushState(null, "", url.hash || url.pathname);
          scrollToHash(url.hash);
          reveal();
        } else {
          pending.current = url.hash;
          router.push(url.pathname + url.search + url.hash, { scroll: false });
        }
      }, FADE_MS);
    },
    [router, reveal]
  );

  // Rota nova já está na tela: rola e clareia.
  React.useEffect(() => {
    if (pending.current === null) return;
    const hash = pending.current;
    pending.current = null;
    scrollToHash(hash);
    reveal();
  }, [pathname, reveal]);

  const value = React.useMemo(() => ({ navigate }), [navigate]);

  return (
    <TransitionContext.Provider value={value}>
      {children}
      <div className={cn("fade-black", dark && "on")} aria-hidden />
    </TransitionContext.Provider>
  );
}

export const usePageTransition = () => React.useContext(TransitionContext);

/** next/link com o fade para preto. Cliques com Ctrl/Cmd (nova aba) seguem normais. */
export function TransitionLink({
  href,
  onClick,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "href"> & { href: string }) {
  const { navigate } = usePageTransition();
  return (
    <Link
      href={href}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(href);
      }}
    />
  );
}
