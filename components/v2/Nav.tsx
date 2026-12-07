"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

/** Barra da v2: frase à esquerda que vira um ponto ao rolar, pílula "Contato ☰" à direita. */
export default function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 60);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <>
      <header className={`v2-nav${scrolled ? " is-scrolled" : ""}`}>
        <Link href="/" className="v2-brand" aria-label="Áquila Oliveira — início">
          <span className="v2-dot" aria-hidden />
          <span className="v2-statement"><b>ÁQUILA OLIVEIRA</b> é diretor audiovisual em Salvador.</span>
        </Link>
        <button className="v2-pill v2-menu-btn" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="v2-menu">
          Contato <span className="v2-burger" aria-hidden><i /><i /><i /></span>
        </button>
      </header>

      <div id="v2-menu" className={`v2-menu${open ? " is-open" : ""}`} inert={!open}>
        <button className="v2-pill v2-close" onClick={() => setOpen(false)}>Fechar ✕</button>
        <nav onClick={() => setOpen(false)}>
          <Link href="/">Início</Link>
          <Link href="/trabalhos">Trabalhos</Link>
          <Link href="/sobre">Sobre</Link>
          <Link href="/portfolio">Portfólio</Link>
          <Link href="/#contato">Contato</Link>
        </nav>
        <div className="v2-menu-foot v2-mono">
          <a href="mailto:contato@aquilaoliveira.com">contato@aquilaoliveira.com</a>
          <span>Salvador, BA — Brasil</span>
        </div>
      </div>
    </>
  );
}
