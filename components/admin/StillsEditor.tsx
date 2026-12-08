"use client";
import { useState } from "react";

/** Fotos da página do projeto: adicionar por link, reordenar (↑ ↓) e remover. Envia uma URL por linha em `stills`. */
export default function StillsEditor({ initial }: { initial: string[] }) {
  const [list, setList] = useState<string[]>(initial);
  const [draft, setDraft] = useState("");
  const [bad, setBad] = useState(false);

  const move = (i: number, d: -1 | 1) => setList(l => {
    const j = i + d; if (j < 0 || j >= l.length) return l;
    const n = [...l]; [n[i], n[j]] = [n[j], n[i]]; return n;
  });
  const add = () => {
    const v = draft.trim(); if (!v) return;
    try { const u = new URL(v); if (u.protocol !== "http:" && u.protocol !== "https:") throw 0; } catch { setBad(true); return; }
    setBad(false); setList(l => l.includes(v) ? l : [...l, v]); setDraft("");
  };

  return (
    <div className="stills-ed">
      <input type="hidden" name="stills" value={list.join("\n")} />
      {list.length > 0 && (
        <ol className="stills-list">
          {list.map((u, i) => (
            <li key={u}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" loading="lazy" />
              <span className="stills-n">{i + 1}</span>
              <div className="stills-btns">
                <button type="button" className="btn ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir foto ${i + 1}`}>↑</button>
                <button type="button" className="btn ghost" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={`Descer foto ${i + 1}`}>↓</button>
                <button type="button" className="btn ghost" onClick={() => setList(l => l.filter((_, k) => k !== i))} aria-label={`Remover foto ${i + 1}`}>✕</button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="stills-add">
        <input type="url" inputMode="url" value={draft} placeholder="Link da foto (https://…)"
               onChange={e => { setDraft(e.target.value); setBad(false); }}
               onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="btn ghost" onClick={add}>Adicionar</button>
      </div>
      {bad && <small className="adm-err">Use um link completo começando com https://</small>}
    </div>
  );
}
