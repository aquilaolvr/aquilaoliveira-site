"use client";
import { useEffect, useRef } from "react";
import { nextMilestones, track, type Milestone } from "@/lib/track";

/** Registra visualização da página do projeto assim que abre. */
export function TrackProjectView({ slug, categoria, cliente }: { slug: string; categoria?: string; cliente?: string }) {
  useEffect(() => {
    track("projeto_ver", { slug, categoria, cliente });
  }, [slug, categoria, cliente]);
  return null;
}

/** Registra página 404 com o caminho tentado para identificar links quebrados. */
export function TrackNotFound() {
  useEffect(() => {
    const detalhe = typeof window !== "undefined" ? window.location.pathname : "desconhecido";
    track("saude_site", { tipo: "404", detalhe });
  }, []);
  return null;
}

/** Player de vídeo hospedado (R2) na página do projeto com rastreamento de play, som, progresso e erro. */
export function HostedVideo({ slug, src, poster }: { slug: string; src: string; poster?: string }) {
  const sent = useRef(new Set<Milestone>());
  const playSent = useRef(false);
  const somSent = useRef(false);

  return (
    <video
      src={src}
      controls
      autoPlay
      muted
      playsInline
      preload="metadata"
      poster={poster}
      onPlay={() => {
        if (playSent.current) return;
        playSent.current = true;
        track("video_interacao", { slug, local: "projeto", acao: "play" });
      }}
      onVolumeChange={e => {
        const v = e.currentTarget;
        if (!v.muted && v.volume > 0 && !somSent.current) {
          somSent.current = true;
          track("video_interacao", { slug, local: "projeto", acao: "som" });
        }
      }}
      onTimeUpdate={e => {
        const { duration, currentTime } = e.currentTarget;
        if (!duration || !Number.isFinite(duration)) return;
        for (const marco of nextMilestones(currentTime / duration, sent.current)) {
          sent.current.add(marco);
          track("video_interacao", { slug, local: "projeto", acao: "progresso", marco });
        }
      }}
      onError={() => {
        track("saude_site", { tipo: "erro_video", detalhe: `${slug}:projeto` });
      }}
    />
  );
}
