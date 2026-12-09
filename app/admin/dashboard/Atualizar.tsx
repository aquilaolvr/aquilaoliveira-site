"use client";
import { useState, useTransition } from "react";
import { atualizarNumeros } from "./actions";

export default function Atualizar() {
  const [msg, setMsg] = useState("");
  const [pend, start] = useTransition();
  return (
    <span className="db-atual">
      <button type="button" className="btn sm" disabled={pend}
        onClick={() => start(async () => {
          const r = await atualizarNumeros();
          setMsg(r.ok ? "Pedido enviado: os números chegam em alguns minutos." : "Não deu para acionar agora (falta GITHUB_DISPATCH_TOKEN). Eles atualizam sozinhos 1x por dia.");
        })}>
        {pend ? "Pedindo…" : "Atualizar números agora"}
      </button>
      {msg && <span className="mute">{msg}</span>}
    </span>
  );
}
