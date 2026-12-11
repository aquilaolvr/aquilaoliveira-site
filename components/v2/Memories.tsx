import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "./Icon";
import MemClip from "./MemClip";

export type Memory = { slug: string; title: string; cover: string; clip?: string };

/**
 * Posição de cada janelinha, escolhida à mão em volta da frase (a faixa do meio fica livre).
 * x/y em % da tela, w em vw, r = proporção. m* = no celular (só as 8 primeiras aparecem lá).
 */
const SPOTS: { x: number; y: number; w: number; r: string; mx?: number; my?: number; mw?: number }[] = [
  { x: 4, y: 12, w: 13, r: "16/10", mx: 4, my: 10, mw: 34 },
  { x: 22, y: 6, w: 9, r: "4/5", mx: 46, my: 7, mw: 22 },
  { x: 37, y: 9, w: 12, r: "16/9", mx: 74, my: 13, mw: 22 },
  { x: 57, y: 4, w: 8.5, r: "1/1", mx: 8, my: 24, mw: 24 },
  { x: 71, y: 11, w: 14, r: "16/10", mx: 56, my: 27, mw: 30 },
  { x: 2.5, y: 38, w: 9.5, r: "4/5", mx: 6, my: 64, mw: 30 },
  { x: 87, y: 31, w: 9.5, r: "4/5", mx: 50, my: 62, mw: 24 },
  { x: 7, y: 70, w: 12, r: "16/9", mx: 20, my: 79, mw: 34 },
  { x: 84, y: 58, w: 12, r: "16/10" },
  { x: 25, y: 77, w: 8.5, r: "1/1" },
  { x: 41, y: 73, w: 13, r: "16/10" },
  { x: 61, y: 71, w: 9, r: "4/5" },
  { x: 74, y: 80, w: 10, r: "16/9" },
  { x: 14, y: 52, w: 7, r: "1/1" },
];

/** Quantas janelas viram vídeo (só no computador). */
const CLIP_SPOTS = [0, 4, 8, 10];

/**
 * Abertura da página Projetos: a frase grande no meio e, 3 s depois, os projetos aparecendo ao fundo
 * como "memórias" (janelinhas pequenas, meio apagadas, flutuando devagar). Tudo em CSS: funciona renderizado no servidor.
 */
export default function Memories({ items }: { items: Memory[] }) {
  const list = items.slice(0, SPOTS.length);
  const words = [["CADA", "PROJETO,"], ["UMA", "HISTÓRIA."]];
  let w = 0;
  return (
    <section className="v2-mem" aria-label="Abertura">
      <div className="v2-mem-bg">
        {list.map((p, i) => {
          const s = SPOTS[i];
          const style = {
            "--x": `${s.x}%`, "--y": `${s.y}%`, "--w": `${s.w}vw`, "--r": s.r,
            "--mx": `${s.mx ?? s.x}%`, "--my": `${s.my ?? s.y}%`, "--mw": `${s.mw ?? s.w}vw`,
            "--i": i, "--d": `${16 + (i * 7) % 11}s`, "--dx": `${(i % 2 ? 1 : -1) * (6 + (i % 4) * 3)}px`, "--dy": `${(i % 3 ? -1 : 1) * (8 + (i % 5) * 2)}px`,
          } as React.CSSProperties;
          return (
            <Link key={p.slug} href={`/projeto/${p.slug}`} className={`v2-mem-item${s.mx === undefined ? " is-desk" : ""}`} style={style} aria-label={p.title}
              data-track-proj={p.slug} data-track-orig="memorias">
              <span className="v2-mem-frame">
                <Image src={p.cover} alt="" fill sizes={`(max-width: 600px) ${s.mw ?? 30}vw, ${Math.ceil(s.w)}vw`} loading="lazy" />
                {p.clip && CLIP_SPOTS.includes(i) && <MemClip src={p.clip} />}
              </span>
              <span className="v2-mem-title v2-mono">{p.title}</span>
            </Link>
          );
        })}
      </div>
      <div className="v2-mem-vignette" aria-hidden />
      <h1 className="v2-mem-phrase" aria-label="Cada projeto, uma história.">
        {words.map((line, l) => (
          <span key={l} className="v2-mem-line" aria-hidden>
            {line.map(word => <span key={word} className="v2-mem-w"><span style={{ "--i": w++ } as React.CSSProperties}>{word}</span></span>)}
          </span>
        ))}
      </h1>
      <a href="#projetos" className="v2-mem-cue v2-mono v2-ico"><ArrowDown aria-hidden />Role para ver</a>
    </section>
  );
}
