"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Enquanto algo está processando, atualiza a página sozinha. */
export default function AutoRefresh({ every = 8000 }: { every?: number }) {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => router.refresh(), every); return () => clearInterval(t); }, [router, every]);
  return <p className="adm-note"><span className="op-spin sm" /> Processando… esta página se atualiza sozinha.</p>;
}
