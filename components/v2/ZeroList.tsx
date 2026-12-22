"use client";
import { ArrowRight, Play } from "./Icon";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Slides from "./Slides";
import { useVertical } from "@/lib/useVertical";
import { canOptimize } from "@/lib/media";
import { track } from "@/lib/track";

export type ZeroItem = {
  slug: string; title: string; client: string; line: string; cover: string; stills?: string[]; views?: string | null;
  /** descrição curta, mostrada ao lado do vídeo */
  desc?: string;
  /** prévia horizontal (16:9) */
  video?: string;
  /** prévia vertical (9:16) */
  vvideo?: string;
  /** trabalho vertical de origem: aparece sempre em pé, também no computador */
  vertical?: boolean;
};

/** Um projeto no estilo da ZERO: card arredondado, vídeo tocando sozinho quando aparece na tela. Em pé (9:16) quando a prévia é vertical. */
function ZeroCard({ p, tall }: { p: ZeroItem; tall: boolean }) {
  const vid = useRef<HTMLVideoElement>(null);
  const src = tall ? p.vvideo : p.video;
  const [playingFrame, setPlayingFrame] = useState(false);
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    let inView = false;
    const sync = () => {
      if (inView && document.visibilityState === "visible") v.play().catch(() => {});
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      inView = e.intersectionRatio >= 0.25;
      sync();
    }, { threshold: 0.25 });
    io.observe(v);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [src]);

  const onOpen = () => track("projeto_clique", { slug: p.slug, origem: "selecionados" });

  return (
    <article className="v2-zero-item">
      <Link href={`/projeto/${p.slug}`} className={`v2-zero-card${tall ? " is-tall" : ""}`} aria-label={p.title} onClick={onOpen}>
        {!src && p.stills && p.stills.length > 1
          ? <Slides imgs={[p.cover, ...p.stills.filter(s => s !== p.cover)]} every={2200} eager={false} />
          : <Image src={p.cover} alt="" fill sizes="(max-width: 820px) 100vw, 760px" unoptimized={!canOptimize(p.cover)} />}
        {src && (
          <video ref={vid} className={playingFrame ? "is-ready" : ""} muted loop playsInline preload="none" src={src}
            onPlaying={() => setPlayingFrame(true)} />
        )}
        {p.views && <span className="v2-views v2-mono v2-ico"><Play weight="fill" aria-hidden />{p.views} views</span>}
      </Link>
      <div className="v2-zero-info">
        <span className="v2-mono v2-acc">{p.client}</span>
        <h3><Link href={`/projeto/${p.slug}`} onClick={onOpen}>{p.title}</Link></h3>
        <p className="v2-mono v2-dim">{p.line}</p>
        {p.desc && <p className="v2-zero-desc">{p.desc}</p>}
        <Link href={`/projeto/${p.slug}`} className="v2-pill v2-pill-sm" tabIndex={-1} onClick={onOpen}>Ver projeto <ArrowRight aria-hidden /></Link>
      </div>
    </article>
  );
}

/**
 * Celular (tela em pé): primeiro os trabalhos com prévia vertical, em 9:16 e sem cortar; depois os outros.
 * Computador (tela deitada): a ordem do portfólio; o trabalho vertical de origem também aparece em pé, inteiro.
 */
export default function ZeroList({ items }: { items: ZeroItem[] }) {
  const vertical = useVertical();
  const emPe = (p: ZeroItem) => !!p.vertical || (!!vertical && !!p.vvideo);
  const list = vertical ? [...items.filter(emPe), ...items.filter(p => !emPe(p))] : items;
  return <div className="v2-zero-list">{list.map(p => { const tall = emPe(p); return <ZeroCard key={`${p.slug}-${tall ? "v" : "h"}`} p={p} tall={tall} />; })}</div>;
}
