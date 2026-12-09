"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Capa de um momento do vídeo: você para o vídeo no quadro que quer e clica em "Usar este quadro".
 * Fontes: o clipe do projeto, o arquivo de vídeo do link (.mp4) ou um vídeo do seu computador.
 * (YouTube/Vimeo não deixam tirar quadro no navegador: para eles, use um arquivo do computador.)
 */
export default function QuadroDoVideo({ fontes, onQuadro, ocupado }: {
  fontes: { nome: string; url: string }[]; onQuadro: (img: Blob) => void; ocupado: boolean;
}) {
  const [src, setSrc] = useState(fontes[0]?.url ?? "");
  const [local, setLocal] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => () => { if (local) URL.revokeObjectURL(local); }, [local]);
  const atual = local ?? src;

  const usar = () => {
    const v = ref.current; setErro("");
    if (!v || !v.videoWidth) { setErro("Espere o vídeo carregar e pare no quadro que quer."); return; }
    const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight;
    try {
      c.getContext("2d")!.drawImage(v, 0, 0);
      c.toBlob(b => (b ? onQuadro(b) : setErro("Não consegui tirar o quadro.")), "image/jpeg", 0.92);
    } catch { setErro("Este vídeo não deixa tirar quadro. Use um vídeo do computador."); }
  };

  return (
    <div className="ed-quadro">
      <div className="ed-row">
        {fontes.map(f => <button key={f.url} type="button" className={`btn sm${!local && src === f.url ? " primary" : " ghost"}`} onClick={() => { setLocal(null); setSrc(f.url); }}>{f.nome}</button>)}
        <label className="btn ghost sm ed-file">Vídeo do computador
          <input type="file" accept="video/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) setLocal(URL.createObjectURL(f)); e.target.value = ""; }} />
        </label>
      </div>
      {atual ? (
        <>
          <video ref={ref} key={atual} src={atual} controls muted playsInline preload="metadata" crossOrigin="anonymous" className="ed-clip" />
          <div className="ed-row">
            <button type="button" className="btn primary" disabled={ocupado} onClick={usar}>Usar este quadro como capa</button>
            <button type="button" className="btn ghost sm" onClick={() => { const v = ref.current; if (v) v.currentTime = Math.max(0, v.currentTime - 1 / 25); }}>◀ quadro</button>
            <button type="button" className="btn ghost sm" onClick={() => { const v = ref.current; if (v) v.currentTime = v.currentTime + 1 / 25; }}>quadro ▶</button>
          </div>
        </>
      ) : <small className="mute">Escolha um vídeo do computador para tirar o quadro.</small>}
      {erro && <small className="adm-err">{erro}</small>}
    </div>
  );
}
