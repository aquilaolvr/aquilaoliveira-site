"use client";
import { useTransition } from "react";
import { apagarFoto, mostrarFoto } from "./actions";

export default function FotoLivreCard({ f }: { f: { id: string; url: string; legenda: string; mostrar: boolean } }) {
  const [pend, start] = useTransition();
  return (
    <figure className={`ft-card${f.mostrar ? "" : " off"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={f.url} alt={f.legenda} loading="lazy" />
      <figcaption>
        <span>{f.legenda || "Sem legenda"}</span>
        <span className="ft-acoes">
          <button type="button" className="btn ghost sm" disabled={pend} onClick={() => start(() => mostrarFoto(f.id, !f.mostrar))}>{f.mostrar ? "Esconder" : "Mostrar"}</button>
          <button type="button" className="btn ghost sm" disabled={pend} onClick={() => { if (confirm("Apagar esta foto?")) start(() => apagarFoto(f.id)); }}>Apagar</button>
        </span>
      </figcaption>
    </figure>
  );
}
