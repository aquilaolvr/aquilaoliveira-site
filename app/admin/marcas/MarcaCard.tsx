"use client";
import { useState } from "react";
import { logoParaPng } from "@/lib/imagem";
import { browserClient } from "@/lib/supabase/browser";
import { aprovarLogo, buscarLogo, confirmarLogo, logoDoLink, pedirUploadLogo, salvarMarca } from "./actions";

export type MarcaUI = { id: string; nome: string; site: string; logo_url: string; logo_status: string; mostrar_no_site: boolean; ordem: string; tipo: string; projetos: number };

const STATUS: Record<string, [string, string]> = {
  pendente: ["sem logo", "b-falhou"], automatico: ["achado — aprovar?", "b-rascunho"], aprovado: ["aprovado", "b-publicado"],
};

export default function MarcaCard({ m }: { m: MarcaUI }) {
  const [d, setD] = useState({ nome: m.nome, site: m.site, mostrar_no_site: m.mostrar_no_site, ordem: m.ordem, tipo: m.tipo });
  const [logo, setLogo] = useState(m.logo_url);
  const [status, setStatus] = useState(m.logo_status);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const mudou = d.nome !== m.nome || d.site !== m.site || d.mostrar_no_site !== m.mostrar_no_site || d.ordem !== m.ordem || d.tipo !== m.tipo;

  async function faz(nome: string, fn: () => Promise<void>) {
    setBusy(nome); setMsg(null);
    try { await fn(); } catch (e) { setMsg({ ok: false, t: e instanceof Error ? e.message : "Algo deu errado." }); }
    setBusy(null);
  }
  async function enviar(png: Blob, st: "automatico" | "aprovado") {
    const r = await pedirUploadLogo(m.id); if (!r.ok) throw new Error(r.erro);
    const { error } = await browserClient().storage.from("media").uploadToSignedUrl(r.path, r.token, png, { contentType: "image/png" });
    if (error) throw new Error(`Não consegui enviar: ${error.message}`);
    const c = await confirmarLogo(m.id, r.path, st); if (!c.ok) throw new Error(c.erro);
    setLogo(c.url); setStatus(st);
  }
  const buscar = () => faz("Buscando…", async () => {
    const r = await buscarLogo(m.id); if (!r.ok) throw new Error(r.erro);
    await enviar(await logoParaPng(r.dataUrl), "automatico");
    setMsg({ ok: true, t: `Achado no ${r.fonte}. Confira e aprove.` });
  });
  const subir = (f?: File) => f && faz("Enviando…", async () => {
    await enviar(await logoParaPng(f), "aprovado");     // subido à mão = já aprovado
    setMsg({ ok: true, t: "Logo enviado e aprovado." });
  });
  const [link, setLink] = useState("");
  const doLink = () => link.trim() && faz("Baixando…", async () => {
    const r = await logoDoLink(m.id, link); if (!r.ok) throw new Error(r.erro);
    await enviar(await logoParaPng(r.dataUrl), "aprovado");   // você escolheu o link = já aprovado
    setLink("");
    setMsg({ ok: true, t: "Logo baixado, fundo limpo e aprovado." });
  });
  const salvar = () => faz("Salvando…", async () => {
    const r = await salvarMarca(m.id, d); if (!r.ok) throw new Error(r.erro);
    setMsg({ ok: true, t: "Salvo." });
  });

  const [rot, cls] = STATUS[status] ?? STATUS.pendente;
  return (
    <div className="mc">
      <div className="mc-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img src={logo} alt={`Logo ${d.nome}`} /> : <span>{d.nome}</span>}
      </div>
      <div className="mc-head"><b>{d.nome}</b><span className={`badge ${cls}`}>{rot}</span></div>
      <small className="mute">{m.projetos} {m.projetos === 1 ? "projeto" : "projetos"}</small>
      <div className="mc-row">
        <button type="button" className="btn sm" disabled={!!busy} onClick={buscar}>Buscar logo</button>
        <label className="btn ghost sm ed-file">Subir PNG<input type="file" accept="image/png,image/svg+xml,image/webp,image/jpeg" hidden disabled={!!busy}
          onChange={e => { subir(e.target.files?.[0]); e.target.value = ""; }} /></label>
        {logo && status !== "aprovado" && <button type="button" className="btn primary sm" disabled={!!busy} onClick={() => faz("…", async () => { await aprovarLogo(m.id, true); setStatus("aprovado"); })}>Aprovar</button>}
        {logo && <button type="button" className="btn ghost sm" disabled={!!busy} onClick={() => faz("…", async () => { await aprovarLogo(m.id, false); setLogo(""); setStatus("pendente"); })}>Remover logo</button>}
      </div>
      <form className="mc-link" onSubmit={e => { e.preventDefault(); doLink(); }}>
        <input value={link} onChange={e => setLink(e.target.value)} placeholder="ou cole o link da imagem do logo" disabled={!!busy} aria-label="Link da imagem do logo" />
        <button className="btn sm" disabled={!!busy || !link.trim()}>Baixar</button>
      </form>
      <details className="mc-edit">
        <summary>Editar nome, site e ordem</summary>
        <label>Nome<input value={d.nome} onChange={e => setD({ ...d, nome: e.target.value })} /></label>
        <label>Site (para achar o logo)<input value={d.site} placeholder="ex.: globo.com" onChange={e => setD({ ...d, site: e.target.value })} /></label>
        <label>Ordem<input type="number" value={d.ordem} onChange={e => setD({ ...d, ordem: e.target.value })} /></label>
      </details>
      <label className="mc-tipo">Tipo
        <select value={d.tipo} onChange={e => setD({ ...d, tipo: e.target.value })}>
          <option value="marca">Marca / instituição</option>
          <option value="agencia">Agência / produtora</option>
          <option value="artista">Artista</option>
        </select>
      </label>
      <label className="mc-check"><input type="checkbox" checked={d.mostrar_no_site} onChange={e => setD({ ...d, mostrar_no_site: e.target.checked })} /> Mostrar no site</label>
      {mudou && <button type="button" className="btn primary sm" disabled={!!busy} onClick={salvar}>Salvar</button>}
      {busy && <small className="mute">{busy}</small>}
      {msg && <small className={msg.ok ? "adm-ok" : "adm-err"}>{msg.t}</small>}
    </div>
  );
}
