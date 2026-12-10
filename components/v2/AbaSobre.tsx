"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { mediaSrc } from "@/lib/media";

/**
 * Aba "Sobre mim" meio escondida na borda da tela. Só aparece quando o contato (rodapé) entra na rolagem;
 * fica quase toda para fora e desliza ao passar o mouse (ou ao tocar), para dar vontade de entrar.
 */
export default function AbaSobre() {
  const path = usePathname();
  const [ver, setVer] = useState(false);
  useEffect(() => {
    const alvo = document.getElementById("contato");
    if (!alvo || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setVer(e.isIntersecting), { threshold: 0.05 });
    io.observe(alvo);
    return () => io.disconnect();
  }, [path]);
  if (path?.startsWith("/sobre")) return null;
  return (
    <Link href="/sobre" className={`v2-aba-sobre${ver ? " on" : ""}`} aria-label="Sobre mim: quem está por trás dos projetos" tabIndex={ver ? 0 : -1}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mediaSrc("/media/images/retrato-2026.webp")} alt="" loading="lazy" decoding="async" />
      <span className="v2-mono"><small>Quem está por trás?</small>Sobre mim →</span>
    </Link>
  );
}
