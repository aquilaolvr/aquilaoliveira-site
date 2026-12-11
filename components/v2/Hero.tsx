"use client";
import Link from "next/link";
import { ArrowRight, SpeakerSimpleHigh, SpeakerSimpleSlash } from "./Icon";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useVertical } from "@/lib/useVertical";
import { canOptimize } from "@/lib/media";
import { track } from "@/lib/track";

export type HeroClip = { src: string; poster?: string; label?: string };

type Playback = {
  current: number;
  previous: number | null;
  next: "idle" | "preload" | "play";
};

const FADE_MS = 900;

/**
 * Abertura da v2: vídeo principal em tela cheia com a marca por cima.
 * Com um vídeo só (o corte de 1 a 1min30 dos melhores trabalhos), ele fica em loop.
 * Enquanto esse corte não existe, passa pelos clipes atuais em sequência.
 * Tela em pé (celular) usa as prévias verticais (`vclips`), sem cortar; tela deitada usa as horizontais (`clips`).
 * Girou o aparelho: o reel recomeça no formato novo.
 */
/** `center`: o nome ÁQUILA pequeno no meio da tela com um botão para os projetos; sem legenda nem botão de som. */
export default function Hero({ clips, vclips = [], center = false }: { clips: HeroClip[]; vclips?: HeroClip[]; center?: boolean }) {
  const vertical = useVertical();
  const useV = vertical === true && vclips.length > 0;
  // Antes de saber o formato da tela (primeiro quadro), mostra só a capa: nenhum vídeo começa a baixar à toa.
  return <HeroPlayer key={useV ? "v" : "h"} clips={useV ? vclips : clips} ready={vertical !== null} center={center} />;
}

function HeroPlayer({ clips, ready, center }: { clips: HeroClip[]; ready: boolean; center: boolean }) {
  const [playback, setPlayback] = useState<Playback>({ current: 0, previous: null, next: "idle" });
  const [muted, setMuted] = useState(true);
  const [visible, setVisible] = useState(true);
  const [hasFrame, setHasFrame] = useState(false);
  const section = useRef<HTMLElement>(null);
  const videos = useRef(new Map<number, HTMLVideoElement>());
  const hasClips = clips.length > 0;
  const single = clips.length === 1;
  const current = hasClips ? playback.current % clips.length : 0;
  const next = hasClips ? (current + 1) % clips.length : 0;
  const playing = !single && playback.next === "play" ? next : current;
  const playingSrc = clips[playing]?.src;
  const previous = playback.previous;

  useEffect(() => {
    const hero = section.current;
    if (!hero) return;
    let inView = true;
    const update = () => setVisible(inView && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer.observe(hero);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [hasClips]);

  useEffect(() => {
    const video = videos.current.get(playing);
    if (!video) return;
    if (visible && !video.ended) {
      video.play().catch(() => {
        if (!video.muted) {
          video.muted = true;
          setMuted(true);
          video.play().catch(() => {});
        }
      });
    } else {
      video.pause();
    }
  }, [playing, playingSrc, visible]);

  useEffect(() => {
    if (previous === null) return;
    // Mantém o último quadro por baixo do clipe novo durante a transição do CSS.
    const timer = window.setTimeout(() => {
      setPlayback(state => ({ ...state, previous: null }));
    }, FADE_MS);
    return () => window.clearTimeout(timer);
  }, [previous]);

  if (!hasClips) return null;
  const layers = [current];
  if (previous !== null && previous !== current && clips[previous]) {
    layers.unshift(previous);
  } else if (!single && playback.next !== "idle") {
    layers.push(next);
  }

  function toggleSound() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (!nextMuted) track("video_interacao", { slug: "hero", local: "hero", acao: "som" });
    const video = videos.current.get(playing);
    if (video) {
      video.muted = nextMuted;
      if (visible && !video.ended) video.play().catch(() => {});
    }
  }

  const firstPoster = clips[0]?.poster;

  return (
    <section ref={section} className={`v2-hero2${center ? " is-center" : ""}`} aria-label="Vídeo dos melhores trabalhos">
      {!hasFrame && firstPoster && (
        <Image
          src={firstPoster}
          alt=""
          fill
          preload
          sizes="100vw"
          quality={85}
          unoptimized={!canOptimize(firstPoster)}
          className="v2-hero2-poster"
        />
      )}
      {(ready ? layers : []).map(index => (
        <video
          key={index}
          ref={el => {
            if (el) videos.current.set(index, el);
            else videos.current.delete(index);
          }}
          className={index === current ? "is-on" : index === previous ? "is-previous" : ""}
          muted={muted}
          playsInline
          loop={single}
          autoPlay={index === current && visible}
          preload="auto"
          onTimeUpdate={event => {
            if (single || index !== current || previous !== null || playback.next !== "idle") return;
            const { duration, currentTime } = event.currentTarget;
            if (duration - currentTime <= Math.min(2, duration / 2)) {
              setPlayback(state => state.next === "idle" ? { ...state, next: "preload" } : state);
            }
          }}
          onEnded={() => {
            if (!single && index === current) setPlayback(state => ({ ...state, previous: null, next: "play" }));
          }}
          onPlaying={() => {
            if (!hasFrame) setHasFrame(true);
            if (playback.next === "play" && index === next) {
              setPlayback({ current: next, previous: current, next: "idle" });
            }
          }}
          onError={() => {
            track("saude_site", { tipo: "erro_video", detalhe: clips[index]?.label || clips[index]?.src || "hero" });
            if (single) return;
            if (index === next && playback.next === "play") {
              setPlayback({ current: (next + 1) % clips.length, previous: null, next: "idle" });
            } else if (index === current) {
              setPlayback({ current: next, previous: null, next: "idle" });
            }
          }}
          src={clips[index].src}
        />
      ))}
      <div className="v2-hero2-shade" aria-hidden />
      {center ? (
        <div className="v2-hero-center">
          <h1 className="v2-wordmark v2-hero-name" aria-label="Áquila Oliveira">ÁQUILA</h1>
          <Link href="/projetos" className="v2-pill v2-pill-big v2-pill-line"
            onClick={() => track("navegacao_clique", { destino: "/projetos", local: "hero" })}>Ver projetos <ArrowRight aria-hidden /></Link>
        </div>
      ) : (<>
        <h1 className="v2-wordmark v2-hero2-mark" aria-label="Áquila Oliveira">
          <span className="v2-orb" aria-hidden />
          <span>ÁQUILA</span>
        </h1>
        <div className="v2-hero2-bar v2-mono">
          <span>{single ? "Reel 2014 — 2026" : `Reel · ${clips[current].label ?? ""}`}</span>
          <button className="v2-pill v2-pill-sm" onClick={toggleSound} aria-pressed={!muted}>
            {muted ? <><SpeakerSimpleSlash aria-hidden /> Ligar som</> : <><SpeakerSimpleHigh aria-hidden /> Desligar som</>}
          </button>
        </div>
      </>)}
    </section>
  );
}
