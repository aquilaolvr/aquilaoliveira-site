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
 * Rádio: já começa ligada. Toca assim que a página abre, se o navegador deixar; senão, no primeiro clique/toque.
 * Na tela fica só um botão com o alto-falante: clicou, pausa; clicou de novo, volta a tocar.
 * Com faixas próprias usa <audio>; senão, a playlist do YouTube num player escondido.
 */
export default function Radio({ youtubePlaylist, tracks }: { youtubePlaylist: string; tracks: { src: string; title: string }[] }) {
  // want: a rádio está ligada (padrão: sim). playing: o som está saindo de fato.
  const [want, setWant] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [i, setI] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const yt = useRef<YTPlayer | null>(null);
  const wantRef = useRef(true);
  const useAudio = tracks.length > 0;
  const list = youtubePlaylist ? playlistId(youtubePlaylist) : "";

  const startYT = () => {
    if (!host.current || yt.current || !list) return;
    const make = () => {
      yt.current = new window.YT!.Player(host.current!, {
        width: 1, height: 1, host: "https://www.youtube-nocookie.com",
        playerVars: { listType: "playlist", list, autoplay: 1, controls: 0, playsinline: 1, rel: 0 },
        events: {
          onReady: (e: { target: YTPlayer }) => { e.target.setVolume(VOLUME); if (wantRef.current) e.target.playVideo(); },
          onStateChange: (e: { data: number }) => setPlaying(e.data === window.YT!.PlayerState.PLAYING),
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

  const setWanted = (v: boolean) => {
    wantRef.current = v; setWant(v);
    try { sessionStorage.setItem("radio", v ? "on" : "off"); } catch {}
  };
  const play = () => {
    if (useAudio) { const a = audio.current; if (a) { a.volume = VOLUME / 100; a.play().then(() => setPlaying(true)).catch(() => {}); } }
    else if (yt.current) { try { yt.current.playVideo(); } catch {} } // antes do onReady o player ainda não tem os métodos
    else startYT();
  };
  const pause = () => {
    if (useAudio) audio.current?.pause(); else { try { yt.current?.pauseVideo(); } catch {} }
    setPlaying(false);
  };
  const next = () => {
    if (useAudio) setI(n => (n + 1) % tracks.length); else yt.current?.nextVideo();
  };
  const toggle = () => {
    if (want && playing) { setWanted(false); pause(); }
    else { setWanted(true); play(); } // ligada mas ainda muda (navegador bloqueou): o clique faz tocar
  };

  // Começa ligada: tenta tocar assim que a página abre. Se o navegador bloquear,
  // toca no primeiro clique/toque/tecla da pessoa em qualquer lugar do site.
  useEffect(() => {
    if (!useAudio && !list) return;
    let saved: string | null = null;
    try { saved = sessionStorage.getItem("radio"); } catch {}
    if (saved === "off") { wantRef.current = false; setWant(false); return; } // a pessoa desligou nesta visita
    play();
    const first = (e: Event) => {
      if ((e.target as HTMLElement)?.closest?.(".v2-radio")) return; // o próprio botão cuida disso
      if (wantRef.current) play();
      evs.forEach(ev => window.removeEventListener(ev, first));
    };
    const evs = ["pointerdown", "keydown", "touchend"];
    evs.forEach(ev => window.addEventListener(ev, first, { passive: true }));
    return () => evs.forEach(ev => window.removeEventListener(ev, first));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useAudio, list]);

  useEffect(() => { if (useAudio && playing) audio.current?.play().catch(() => {}); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!useAudio && !list) return null;

  return (
    <div className={`v2-radio${want ? " is-on" : ""}${playing ? " is-playing" : ""}`}>
      {useAudio && <audio ref={audio} src={tracks[i]?.src} onEnded={next} preload="none" />}
      {!useAudio && <div className="v2-radio-yt" aria-hidden><div ref={host} /></div>}
      <button className="v2-radio-play" onClick={toggle}
        aria-label={want ? "Pausar música" : "Tocar música"} aria-pressed={want} title={want ? "Pausar música" : "Tocar música"}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M11 5 6 9H3v6h3l5 4V5z" fill="currentColor" />
          {want
            ? <><path className="v2-wave" d="M15.5 8.5a5 5 0 0 1 0 7" /><path className="v2-wave v2-wave2" d="M18.5 5.5a9 9 0 0 1 0 13" /></>
            : <><path d="m16 9 5 6" /><path d="m21 9-5 6" /></>}
        </svg>
      </button>
    </div>
  );
}
