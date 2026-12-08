"use client";
import { useMemo, useState } from "react";

type Detected = { name: string; embed?: string; file?: string; warn?: string };

/** Reconhece a plataforma do link para mostrar etiqueta e prévia. */
export function detect(url: string): Detected | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const h = u.hostname.replace(/^www\./, "");
    const yt = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);
    if (yt) return { name: "YouTube", embed: `https://www.youtube.com/embed/${yt[1]}` };
    const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vm) return { name: "Vimeo", embed: `https://player.vimeo.com/video/${vm[1]}` };
    const dr = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
    if (dr) return { name: "Google Drive", embed: `https://drive.google.com/file/d/${dr[1]}/preview` };
    if (h.includes("drive.google")) return { name: "Google Drive" };
    if (h.includes("dropbox")) return { name: "Dropbox" };
    const ig = u.pathname.match(/^\/(p|reel|tv)\/([\w-]+)/);
    if (h.endsWith("instagram.com") && ig) return { name: "Instagram", embed: `https://www.instagram.com/${ig[1]}/${ig[2]}/embed` };
    if (h.includes("instagram")) return { name: "Instagram" };
    if (h.includes("frame.io") || h === "f.io") return { name: "Frame.io", warn: "Links de revisão do Frame.io não baixam por aqui — coloque o arquivo na pasta do Frame.io." };
    if (/\.(mp4|mov|m4v|webm|mkv)$/i.test(u.pathname)) return { name: "Arquivo de vídeo", file: url };
    return { name: h };
  } catch { return null; }
}

export default function LinkField({ name = "url", defaultValue = "", preview = true, autoFocus = false, placeholder }: {
  name?: string; defaultValue?: string; preview?: boolean; autoFocus?: boolean; placeholder?: string;
}) {
  const [v, setV] = useState(defaultValue);
  const d = useMemo(() => (v.trim() ? detect(v.trim()) : null), [v]);
  return (
    <div className="link-field">
      <div className="link-input">
        <input name={name} type="url" inputMode="url" value={v} onChange={e => setV(e.target.value)} autoFocus={autoFocus}
               placeholder={placeholder ?? "Cole o link do vídeo — YouTube, Vimeo, Google Drive, Dropbox, .mp4…"} />
        {d && <span className="link-tag">{d.name}</span>}
      </div>
      {v.trim() && !d && <small className="adm-err">Isso não parece um link (comece com https://).</small>}
      {d?.warn && <small className="op-warn">{d.warn}</small>}
      {preview && d?.embed && <div className="video link-prev"><iframe src={d.embed} title="Prévia" allowFullScreen loading="lazy" /></div>}
      {preview && d?.file && <div className="video link-prev"><video src={d.file} controls muted playsInline /></div>}
    </div>
  );
}
