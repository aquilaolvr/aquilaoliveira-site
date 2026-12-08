"use client";
import { useEffect, useRef, useState } from "react";

type YTPlayer = { playVideo(): void; pauseVideo(): void; nextVideo(): void; setVolume(v: number): void; getVideoData(): { title?: string } };
declare global { interface Window { YT?: { Player: new (el: HTMLElement, o: object) => YTPlayer; PlayerState: { PLAYING: number } }; onYouTubeIframeAPIReady?: () => void } }

/** Volume inicial da rádio (0 a 100); a pessoa ajusta na barrinha e fica salvo. */
const VOLUME = 77;

/** Aceita link de playlist do YouTube ou só o ID. */
function playlistId(v: string) {
  const m = v.match(/[?&]list=([\w-]+)/);
  return m ? m[1] : v.trim();
}

/**
 * Rádio: já começa ligada. Toca uns segundos depois que a página abre (o YouTube é pesado e não deve
 * atrasar a abertura), se o navegador deixar; senão, no primeiro clique/toque.
 * Na tela: o botão do alto-falante (clicou, pausa; clicou de novo, volta a tocar), o nome da música
 * passando ao lado e, com o mouse em cima, a barrinha de volume.
 * Com faixas próprias usa <audio>; senão, a playlist do YouTube num player escondido.
 */
export default function Radio({ youtubePlaylist, tracks }: { youtubePlaylist: string; tracks: { src: string; title: string }[] }) {
  // want: a rádio está ligada (padrão: sim). playing: o som está saindo de fato.
  const [want, setWant] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [i, setI] = useState(0);
  const [title, setTitle] = useState("");
  const [vol, setVol] = useState(VOLUME);
  const volRef = useRef(VOLUME);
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
          onReady: (e: { target: YTPlayer }) => { e.target.setVolume(volRef.current); if (wantRef.current) e.target.playVideo(); },
          onStateChange: (e: { data: number }) => {
            const on = e.data === window.YT!.PlayerState.PLAYING;
            setPlaying(on);
            if (on) { try { setTitle(yt.current?.getVideoData().title ?? ""); } catch {} }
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

  const setWanted = (v: boolean) => {
    wantRef.current = v; setWant(v);
    try { sessionStorage.setItem("radio", v ? "on" : "off"); } catch {}
  };
  const play = () => {
    if (useAudio) { const a = audio.current; if (a) { a.volume = volRef.current / 100; a.play().then(() => setPlaying(true)).catch(() => {}); } }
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
  const changeVol = (v: number) => {
    volRef.current = v; setVol(v);
    if (useAudio) { if (audio.current) audio.current.volume = v / 100; }
    else { try { yt.current?.setVolume(v); } catch {} }
    try { localStorage.setItem("radio-vol", String(v)); } catch {}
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
    try {
      saved = sessionStorage.getItem("radio");
      const v = Number(localStorage.getItem("radio-vol"));
      if (localStorage.getItem("radio-vol") !== null && v >= 0 && v <= 100) { volRef.current = v; setVol(v); }
    } catch {}
    if (saved === "off") { wantRef.current = false; setWant(false); return; } // a pessoa desligou nesta visita
    // O YouTube é pesado: carrega depois que a página já abriu (ou antes, no primeiro gesto).
    const late = useAudio ? (play(), 0) : window.setTimeout(() => { if (wantRef.current) play(); }, 3500);
    const first = (e: Event) => {
      if ((e.target as HTMLElement)?.closest?.(".v2-radio")) return; // o próprio botão cuida disso
      if (wantRef.current) play();
      evs.forEach(ev => window.removeEventListener(ev, first));
    };
    const evs = ["pointerdown", "keydown", "touchend"];
    evs.forEach(ev => window.addEventListener(ev, first, { passive: true }));
    return () => { clearTimeout(late); evs.forEach(ev => window.removeEventListener(ev, first)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useAudio, list]);

  useEffect(() => { if (useAudio && playing) audio.current?.play().catch(() => {}); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (useAudio) setTitle(tracks[i]?.title ?? ""); }, [useAudio, i, tracks]);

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
      <div className="v2-radio-info">
        {title && (
          <div className="v2-radio-title v2-mono" title={title}>
            <span>{title}<i aria-hidden>{title}</i></span>
          </div>
        )}
        <input className="v2-radio-vol" type="range" min={0} max={100} step={1} value={vol}
          onChange={e => changeVol(Number(e.target.value))} aria-label="Volume da música"
          style={{ "--v": `${vol}%` } as React.CSSProperties} />
      </div>
    </div>
  );
}
