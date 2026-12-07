"use client";
import { useEffect, useRef, useState } from "react";

type YTPlayer = { playVideo(): void; pauseVideo(): void; nextVideo(): void; setVolume(v: number): void; getVideoData(): { title?: string } };
declare global { interface Window { YT?: { Player: new (el: HTMLElement, o: object) => YTPlayer; PlayerState: { PLAYING: number } }; onYouTubeIframeAPIReady?: () => void } }

/** Aceita link de playlist do YouTube ou só o ID. */
function playlistId(v: string) {
  const m = v.match(/[?&]list=([\w-]+)/);
  return m ? m[1] : v.trim();
}

/**
 * Rádio Áquila: começa no primeiro clique/toque da pessoa no site (antes disso o navegador não deixa tocar som).
 * Com faixas próprias usa <audio>; senão, a playlist do YouTube num mini player visível no canto.
 */
export default function Radio({ youtubePlaylist, tracks }: { youtubePlaylist: string; tracks: { src: string; title: string }[] }) {
  const [on, setOn] = useState(false);
  const [title, setTitle] = useState("");
  const [open, setOpen] = useState(false);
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
        width: 200, height: 113, host: "https://www.youtube-nocookie.com",
        playerVars: { listType: "playlist", list, autoplay: 1, controls: 0, playsinline: 1, rel: 0 },
        events: {
          onReady: (e: { target: YTPlayer }) => { e.target.setVolume(45); e.target.playVideo(); },
          onStateChange: (e: { data: number; target: YTPlayer }) => {
            if (e.data === window.YT!.PlayerState.PLAYING) { setOn(true); setTitle(e.target.getVideoData().title ?? ""); }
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
    if (useAudio) { const a = audio.current; if (a) { a.volume = 0.45; a.play().then(() => setOn(true)).catch(() => {}); } }
    else if (yt.current) { yt.current.playVideo(); setOn(true); }
    else { setOpen(true); startYT(); }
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
  const now = useAudio ? tracks[i]?.title : title;

  return (
    <div className={`v2-radio${open ? " is-open" : ""}${on ? " is-on" : ""}`}>
      {useAudio && <audio ref={audio} src={tracks[i]?.src} onEnded={next} preload="none" />}
      {!useAudio && <div className="v2-radio-yt"><div ref={host} /></div>}
      <div className="v2-radio-bar">
        <button className="v2-radio-play" onClick={() => { started.current = true; on ? pause() : play(); }} aria-label={on ? "Pausar rádio" : "Tocar rádio"}>
          {on ? <span className="v2-eq" aria-hidden><i /><i /><i /></span> : "▶"}
        </button>
        <button className="v2-radio-info" onClick={() => setOpen(o => !o)} aria-expanded={open}>
          <span className="v2-mono">Rádio Áquila</span>
          <span className="v2-radio-now">{now || (on ? "tocando" : "trilhas dos trabalhos")}</span>
        </button>
        <button className="v2-radio-next" onClick={next} aria-label="Próxima faixa">⏭</button>
      </div>
    </div>
  );
}
