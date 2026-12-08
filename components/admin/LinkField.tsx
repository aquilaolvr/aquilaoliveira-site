"use client";
import { useMemo, useState } from "react";

import { detect } from "@/lib/plataforma";
export { detect };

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
