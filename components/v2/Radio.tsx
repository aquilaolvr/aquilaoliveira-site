"use client";
import { useEffect, useRef, useState } from "react";

type YTPlayer = { playVideo(): void; pauseVideo(): void; nextVideo(): void; setVolume(v: number): void; getVideoData(): { title?: string } };
declare global { interface Window { YT?: { Player: new (el: HTMLElement, o: object) => YTPlayer; PlayerState: { PLAYING: number } }; onYouTubeIframeAPIReady?: () => void } }

/** Aceita link de playlist do YouTube ou só o ID. */
/** Volume da rádio (0 a 100). */
const VOLUME = 100;

function playlistId(v: string) {
  const m = v.match(/[?&]list=([\w-]+)/);
  return m ? m[1] : v.trim();
}

/**
 * Rádio: começa no primeiro clique/toque da pessoa no site (antes disso o navegador não deixa tocar som).
 * Na tela fica só um botão com o alto-falante: clicou, pausa; clicou de novo, volta a tocar.
 * Com faixas próprias usa <audio>; senão, a playlist do YouTube num player escondido.
 */
export default function Radio({ youtubePlaylist, tracks }: { youtubePlaylist: string; tracks: { src: string; title: string }[] }) {
  const [on, setOn] = useState(false);
  const [i, setI] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const yt = useRef<YTPlayer | null>(null);
  const started = useRef(false);
  const useAudio = tracks.length > 0;
  const list = youtubePlaylist ? playlistId(youtubePlaylist) : "";

  const startYT = () => {
    if (!host.current || yt.current || !list) return;
    const make = () => {
      yt.current = new window.YT!.Player(host.current!, {
        width: 1, height: 1, host: "https://www.youtube-nocookie.com",
        playerVars: { listType: "playlist", list, autoplay: 1, controls: 0, playsinline: 1, rel: 0 },
        events: {
          onReady: (e: { target: YTPlayer }) => { e.target.setVolume(VOLUME); e.target.playVideo(); },
          onStateChange: (e: { data: number; target: YTPlayer }) => {
            if (e.data === window.YT!.PlayerState.PLAYING) setOn(true);
          },
        },
      });
    };
    if (window.YT?.Player) make();
    else {
      window.onYouTubeIframeAPIReady = make;
      const s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(s);
    }
  };

  const play = () => {
    if (useAudio) { const a = audio.current; if (a) { a.volume = VOLUME / 100; a.play().then(() => setOn(true)).catch(() => {}); } }
    else if (yt.current) { yt.current.playVideo(); setOn(true); }
    else startYT();
  };
  const pause = () => {
    if (useAudio) audio.current?.pause(); else yt.current?.pauseVideo();
    setOn(false);
  };
  const next = () => {
    if (useAudio) setI(n => (n + 1) % tracks.length); else yt.current?.nextVideo();
  };

  // começa sozinha no primeiro gesto da pessoa (clique, toque ou tecla)
  useEffect(() => {
    if (!useAudio && !list) return;
    const first = (e: Event) => {
      if (started.current) return;
      if ((e.target as HTMLElement)?.closest?.(".v2-radio")) return; // o próprio botão cuida disso
      started.current = true;
      play();
    };
    const evs = ["pointerdown", "keydown", "touchend"];
    evs.forEach(ev => window.addEventListener(ev, first, { once: false, passive: true }));
    return () => evs.forEach(ev => window.removeEventListener(ev, first));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useAudio, list]);

  useEffect(() => { if (useAudio && on) audio.current?.play().catch(() => {}); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!useAudio && !list) return null;

  return (
    <div className={`v2-radio${on ? " is-on" : ""}`}>
      {useAudio && <audio ref={audio} src={tracks[i]?.src} onEnded={next} preload="none" />}
      {!useAudio && <div className="v2-radio-yt" aria-hidden><div ref={host} /></div>}
      <button className="v2-radio-play" onClick={() => { started.current = true; on ? pause() : play(); }}
        aria-label={on ? "Pausar música" : "Tocar música"} aria-pressed={on} title={on ? "Pausar música" : "Tocar música"}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
          {on
            ? <><path className="v2-wave" d="M15.5 8.5a5 5 0 0 1 0 7" /><path className="v2-wave v2-wave2" d="M18.5 5.5a9 9 0 0 1 0 13" /></>
            : <><path d="m16 9 5 6" /><path d="m21 9-5 6" /></>}
        </svg>
      </button>
    </div>
  );
}
