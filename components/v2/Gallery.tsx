"use client";
import { Play, X } from "./Icon";
import { useEffect, useMemo, useState } from "react";
import type { Project } from "@/lib/types";
import Tile from "./Tile";
import { fmtViews } from "@/lib/v2";
import { track } from "@/lib/track";

type Item = { p: Project; tags: string[]; setores: string[] };
type Opt = { key: string; label: string };

// Ritmo da parede (como numa galeria): 2 obras médias, 1 grande, 3 pequenas — e repete.
const RHYTHM: ("m" | "l" | "s")[] = ["m", "m", "l", "s", "s", "s"];

/**
 * Filtro de loja: uma lista única de categorias, com seleção múltipla e contagem, comportamento de galeria:
 * ao trocar o filtro a parede "esvazia" e as obras escolhidas são penduradas de novo, uma a uma.
 */
export default function Gallery({ items, cats, setores, visible: nVisible }: { items: Item[]; cats: Opt[]; setores: Opt[]; visible: number }) {
  const [sel, setSel] = useState<string[]>([]);
  const [selSet, setSelSet] = useState<string[]>([]);
  const [openMore, setOpenMore] = useState(false);
  const [phase, setPhase] = useState<"in" | "out">("in");
  const [hung, setHung] = useState<Item[]>(items);

  // Seleção múltipla: a obra aparece se tiver qualquer uma das categorias marcadas.
  const any = (have: string[], s: string[]) => s.length === 0 || s.some(t => have.includes(t));
  const visible = useMemo(() => items.filter(it => any(it.tags, sel) && any(it.setores, selSet)), [items, sel, selSet]);
  // Contagem de cada opção considerando o outro grupo já aplicado.
  const count = (k: string) => items.filter(it => it.tags.includes(k) && any(it.setores, selSet)).length;
  const countSet = (k: string) => items.filter(it => it.setores.includes(k) && any(it.tags, sel)).length;

  // Troca de obras: esvazia a parede, depois pendura de novo.
  useEffect(() => {
    setPhase("out");
    const t = setTimeout(() => { setHung(visible); setPhase("in"); window.scrollTo({ top: Math.min(window.scrollY, 420), behavior: "smooth" }); }, 380);
    return () => clearTimeout(t);
  }, [visible]);

  const toggle = (k: string, tipo: "categoria" | "tag" = "categoria") => {
    const next = sel.includes(k) ? sel.filter(x => x !== k) : [...sel, k];
    setSel(next);
    const resultados = items.filter(it => any(it.tags, next) && any(it.setores, selSet)).length;
    track("filtro_projetos", { filtro: k, tipo, resultados });
  };
  const toggleSet = (k: string) => {
    const next = selSet.includes(k) ? selSet.filter(x => x !== k) : [...selSet, k];
    setSelSet(next);
    const resultados = items.filter(it => any(it.tags, sel) && any(it.setores, next)).length;
    track("filtro_projetos", { filtro: k, tipo: "setor", resultados });
  };
  const clear = () => {
    if (sel.length + selSet.length > 0) track("filtro_projetos", { filtro: "todas", tipo: "limpar", resultados: items.length });
    setSel([]); setSelSet([]);
  };
  const label = (k: string) => [...cats, ...setores].find(o => o.key === k)?.label ?? k;
  const main = cats.slice(0, nVisible);
  const more = cats.slice(nVisible);
  const moreOn = more.some(o => sel.includes(o.key));

  return (
    <section className="v2-gallery">
      <div className="v2-filters">
        <div className="v2-filter-row" role="group" aria-label="Categorias (pode marcar mais de uma)">
          <button className={`v2-pill${sel.length + selSet.length === 0 ? " is-on" : ""}`} onClick={clear} aria-pressed={sel.length + selSet.length === 0}>Todas <sup>{items.length}</sup></button>
          {main.map(o => (
            <button key={o.key} className={`v2-pill${sel.includes(o.key) ? " is-on" : ""}`} onClick={() => toggle(o.key)} aria-pressed={sel.includes(o.key)}>
              {o.label} <sup>{count(o.key)}</sup>
            </button>
          ))}
          {more.length > 0 && (
            <button className={`v2-pill v2-pill-ghost${openMore || moreOn ? " is-on-ghost" : ""}`} onClick={() => setOpenMore(v => !v)} aria-expanded={openMore} aria-controls="v2-more">
              {openMore ? "− Menos categorias" : "+ Mais categorias"}
            </button>
          )}
        </div>

        {setores.length > 0 && (
          <div className="v2-more-group v2-setor-row" role="group" aria-label="Setor ou área (pode marcar mais de um)">
            <span className="v2-mono v2-dim">Setor / área</span>
            <div className="v2-chips">
              {setores.map(o => {
                const n = countSet(o.key);
                return (
                  <button key={o.key} className={`v2-chip${selSet.includes(o.key) ? " is-on" : ""}`} onClick={() => toggleSet(o.key)} aria-pressed={selSet.includes(o.key)} disabled={!n && !selSet.includes(o.key)}>
                    {o.label} <sup>{n}</sup>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {more.length > 0 && (
          <div id="v2-more" className={`v2-more${openMore ? " is-open" : ""}`} inert={!openMore}>
            <div className="v2-more-in">
              <div className="v2-more-group">
                <div className="v2-chips">
                  {more.map(o => (
                    <button key={o.key} className={`v2-chip${sel.includes(o.key) ? " is-on" : ""}`} onClick={() => toggle(o.key)} aria-pressed={sel.includes(o.key)}>
                      {o.label} <sup>{count(o.key)}</sup>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="v2-status v2-mono">
          <span>{visible.length} {visible.length === 1 ? "obra" : "obras"} de {items.length}</span>
          {sel.length + selSet.length > 0 && (
            <span className="v2-active">
              {sel.map(k => <button key={k} onClick={() => toggle(k)}>{label(k)} <X aria-hidden /></button>)}
              {selSet.map(k => <button key={k} onClick={() => toggleSet(k)}>{label(k)} <X aria-hidden /></button>)}
              <button className="v2-clear" onClick={clear}>Limpar tudo</button>
            </span>
          )}
        </div>
      </div>

      <div className={`v2-wall is-${phase}`}>
        {hung.map((it, i) => {
          const size = hung.length === 1 ? "l" : RHYTHM[i % RHYTHM.length];
          return (
            <figure key={it.p.slug} className={`v2-work v2-work-${size}`} style={{ "--i": i % 12 } as React.CSSProperties}>
              <Tile p={it.p} size={size} eager={i < 3} />
              <figcaption className="v2-placard">
                <span className="v2-mono v2-num">{it.p.number}</span>
                <span className="v2-title">{it.p.title}{it.p.year ? <em>, {it.p.year}</em> : null}</span>
                <span className="v2-mono v2-dim">{it.p.client} — {it.p.role}</span>
                {fmtViews(it.p.results?.views) && <span className="v2-mono v2-views-line v2-ico"><Play weight="fill" aria-hidden />{fmtViews(it.p.results?.views)} views{it.p.results?.fonte ? ` · ${it.p.results.fonte}` : ""}</span>}
                <span className="v2-tags">
                  {it.tags.slice(0, 3).map(t => (
                    <button key={t} className={`v2-tag${sel.includes(t) ? " is-on" : ""}`} onClick={() => { if (!sel.includes(t)) toggle(t, "tag"); }}>
                      {label(t)}
                    </button>
                  ))}
                </span>
              </figcaption>
            </figure>
          );
        })}
        {hung.length === 0 && phase === "in" && (
          <p className="v2-empty">Nenhuma obra com essa combinação. <button onClick={clear}>Limpar filtros</button></p>
        )}
      </div>
    </section>
  );
}
