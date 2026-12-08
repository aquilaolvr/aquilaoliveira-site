"use client";
import { useState } from "react";
import type { FichaItem } from "@/lib/types";

/** Ficha técnica: linhas "função — nome", reordenáveis. Envia JSON em `ficha`. */
export default function FichaEditor({ initial }: { initial: FichaItem[] }) {
  const [rows, setRows] = useState<FichaItem[]>(initial.length ? initial : []);
  const set = (i: number, k: keyof FichaItem, v: string) => setRows(r => r.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const move = (i: number, d: -1 | 1) => setRows(r => {
    const j = i + d; if (j < 0 || j >= r.length) return r;
    const n = [...r]; [n[i], n[j]] = [n[j], n[i]]; return n;
  });
  return (
    <div className="ficha-ed">
      <input type="hidden" name="ficha" value={JSON.stringify(rows)} />
      {rows.map((r, i) => (
        <div className="ficha-row" key={i}>
          <input value={r.label} placeholder="Função (Direção)" aria-label="Função" onChange={e => set(i, "label", e.target.value)} />
          <input value={r.value} placeholder="Nome" aria-label="Nome" onChange={e => set(i, "value", e.target.value)} />
          <button type="button" className="btn ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir linha">↑</button>
          <button type="button" className="btn ghost" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Descer linha">↓</button>
          <button type="button" className="btn ghost" onClick={() => setRows(x => x.filter((_, j) => j !== i))} aria-label="Remover linha">✕</button>
        </div>
      ))}
      <button type="button" className="btn ghost" onClick={() => setRows(r => [...r, { label: "", value: "" }])}>+ Linha na ficha</button>
    </div>
  );
}
