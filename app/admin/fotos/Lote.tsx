"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { imagemParaWebp, posterDoVideo } from "@/lib/imagem";
import type { Midia } from "@/lib/midias";
import { enviarArquivo } from "@/lib/envio";
import { confirmarUpload, pedirUpload } from "../projetos/[id]/media-actions";
import { adicionarMidias, confirmarFoto, pedirUploadFoto } from "./actions";

type Item = { key: string; file: File; prev: string; destino: string; legenda: string; estado: "" | "enviando" | "ok" | "erro"; erro?: string };
const LIVRE = "livre";
const ehVideo = (f: File) => f.type.startsWith("video/") || /\.(mov|mp4|m4v|webm)$/i.test(f.name);
const ehMidia = (f: File) => f.type.startsWith("image/") || ehVideo(f);

export default function Lote({ projetos }: { projetos: { id: string; nome: string }[] }) {
  const router = useRouter();
  const [itens, setItens] = useState<Item[]>([]);
  const [todos, setTodos] = useState("");
  const [rodando, setRodando] = useState(false);
  const [arrastando, setArrastando] = useState(false);

  const adiciona = (fs: FileList | null) => {
    const novos = [...(fs ?? [])].filter(ehMidia).slice(0, 100).map(f => ({
      key: `${f.name}-${f.size}-${Math.random()}`, file: f, prev: URL.createObjectURL(f), destino: todos, legenda: "", estado: "" as const,
    }));
    setItens(l => [...l, ...novos]);
  };
  const muda = (key: string, patch: Partial<Item>) => setItens(l => l.map(i => (i.key === key ? { ...i, ...patch } : i)));
  const tira = (key: string) => setItens(l => l.filter(i => i.key !== key));
  const aplicaTodos = (v: string) => { setTodos(v); setItens(l => l.map(i => (i.estado === "ok" ? i : { ...i, destino: v }))); };

  const pendentes = itens.filter(i => i.estado !== "ok");
  const semDestino = pendentes.filter(i => !i.destino).length;

  async function enviar() {
    setRodando(true);
    const porProjeto = new Map<string, Midia[]>();
    const sobe = async (destino: string, kind: "still" | "video", blob: Blob, ext: string) => {
      const r = await pedirUpload(destino, kind, ext); if (!r.ok) throw new Error(r.erro);
      await enviarArquivo(r, blob, blob.type || (kind === "video" ? "video/mp4" : `image/${ext === "jpg" ? "jpeg" : ext}`));
      const c = await confirmarUpload(destino, r.path); if (!c.ok) throw new Error(c.erro);
      return c.url;
    };
    for (const i of pendentes) {
      if (!i.destino) continue;
      muda(i.key, { estado: "enviando", erro: undefined });
      try {
        if (ehVideo(i.file)) {
          if (i.destino === LIVRE) throw new Error("Vídeo só entra em projeto.");
          if (i.file.size > 300 * 1048576) throw new Error("Vídeo maior que 300 MB.");
          let poster: string | null = null;
          try { const p = await imagemParaWebp(await posterDoVideo(i.file), 1280); poster = await sobe(i.destino, "still", p.blob, p.ext); } catch { /* sem capa */ }
          const ext = (i.file.name.match(/\.(mp4|mov|m4v|webm)$/i)?.[1] ?? "mp4").toLowerCase();
          const url = await sobe(i.destino, "video", i.file, ext);
          porProjeto.set(i.destino, [...(porProjeto.get(i.destino) ?? []), { tipo: "video", url, poster }]);
          muda(i.key, { estado: "ok" });
          continue;
        }
        const { blob, ext } = await imagemParaWebp(i.file, 1600);
        if (i.destino === LIVRE) {
          const r = await pedirUploadFoto(ext); if (!r.ok) throw new Error(r.erro);
          await enviarArquivo(r, blob, `image/${ext === "jpg" ? "jpeg" : ext}`);
          const c = await confirmarFoto(r.path, i.legenda); if (!c.ok) throw new Error(c.erro);
        } else {
          const url = await sobe(i.destino, "still", blob, ext);
          porProjeto.set(i.destino, [...(porProjeto.get(i.destino) ?? []), { tipo: "foto", url, home: true }]);
        }
        muda(i.key, { estado: "ok" });
      } catch (e) {
        muda(i.key, { estado: "erro", erro: e instanceof Error ? e.message : "Falhou." });
      }
    }
    for (const [id, itens] of porProjeto) {
      const r = await adicionarMidias(id, itens);
      if (!r.ok) setItens(l => l.map(i => (i.destino === id && i.estado === "ok" ? { ...i, estado: "erro", erro: r.erro } : i)));
    }
    setRodando(false);
    router.refresh();
  }

  return (
    <section className="ft-lote">
      <label className={`ft-drop${arrastando ? " on" : ""}`}
        onDragOver={e => { e.preventDefault(); setArrastando(true); }} onDragLeave={() => setArrastando(false)}
        onDrop={e => { e.preventDefault(); setArrastando(false); adiciona(e.dataTransfer.files); }}>
        <input type="file" accept="image/*,video/*,.mov,.mp4,.m4v,.webm" multiple hidden onChange={e => { adiciona(e.target.files); e.target.value = ""; }} />
        <b>Arraste fotos e vídeos aqui</b><span className="mute">ou clique para escolher (até 100 por vez · vídeo até 300 MB, só para projeto)</span>
      </label>

      {itens.length > 0 && (
        <>
          <div className="hg-barra">
            <label className="mute">Marcar todas como
              <select value={todos} onChange={e => aplicaTodos(e.target.value)} disabled={rodando}>
                <option value="">— escolha —</option>
                <option value={LIVRE}>Foto livre (só galeria)</option>
                {projetos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
            </label>
            <span className="hg-sp" />
            {semDestino > 0 && <span className="mute">{semDestino} sem destino</span>}
            <button type="button" className="btn primary" disabled={rodando || !pendentes.some(i => i.destino)} onClick={enviar}>
              {rodando ? "Enviando…" : `Enviar ${pendentes.filter(i => i.destino).length} arquivos`}
            </button>
          </div>
          <div className="ft-grid">
            {itens.map(i => (
              <figure key={i.key} className={`ft-card ${i.estado}`}>
                {ehVideo(i.file)
                  ? <video src={i.prev} muted preload="metadata" />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={i.prev} alt="" />}
                <figcaption>
                  <select value={i.destino} onChange={e => muda(i.key, { destino: e.target.value })} disabled={rodando || i.estado === "ok"} aria-label="Destino da foto">
                    <option value="">— projeto ou foto livre —</option>
                    <option value={LIVRE}>Foto livre (só galeria)</option>
                    {projetos.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                  </select>
                  {i.destino === LIVRE && <input value={i.legenda} onChange={e => muda(i.key, { legenda: e.target.value })} placeholder="Legenda (opcional)" disabled={rodando || i.estado === "ok"} />}
                  <span className="ft-acoes">
                    {i.estado === "ok" ? <span className="hg-ok">Enviada</span> : i.estado === "enviando" ? <span className="mute">Enviando…</span>
                      : <button type="button" className="btn ghost sm" disabled={rodando} onClick={() => tira(i.key)}>Tirar</button>}
                  </span>
                  {i.erro && <span className="adm-err">{i.erro}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
