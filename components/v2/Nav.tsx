"use client";
import { EnvelopeSimple, List, MapPin, X } from "./Icon";
import Link from "next/link";
import { useEffect, useState } from "react";
import { track } from "@/lib/track";

/** Barra da v2: ponto laranja à esquerda (aparece ao rolar), pílula "Contato" com ícone de menu à direita. */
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
        </Link>
        <button className="v2-pill v2-menu-btn" onClick={() => setOpen(true)} aria-expanded={open} aria-controls="v2-menu">
          Contato <List aria-hidden />
        </button>
      </header>

      <div id="v2-menu" className={`v2-menu${open ? " is-open" : ""}`} inert={!open}>
        <button className="v2-pill v2-close" onClick={() => setOpen(false)}>Fechar <X aria-hidden /></button>
        <nav onClick={() => setOpen(false)}>
          <Link href="/" onClick={() => track("navegacao_clique", { destino: "/", local: "menu" })}>Início</Link>
          <Link href="/projetos" onClick={() => track("navegacao_clique", { destino: "/projetos", local: "menu" })}>Projetos</Link>
          <Link href="/sobre" onClick={() => track("navegacao_clique", { destino: "/sobre", local: "menu" })}>Sobre</Link>
          <Link href="/#contato" onClick={() => track("navegacao_clique", { destino: "/#contato", local: "menu" })}>Contato</Link>
        </nav>
        <div className="v2-menu-foot v2-mono">
          <a className="v2-ico" href="mailto:contato@aquilaoliveira.com"><EnvelopeSimple aria-hidden />contato@aquilaoliveira.com</a>
          <span className="v2-ico"><MapPin aria-hidden />Salvador, BA — Brasil</span>
        </div>
      </div>
    </>
  );
}
