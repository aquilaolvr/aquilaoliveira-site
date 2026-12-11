"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { detect } from "@/components/admin/LinkField";
import SubmitButton from "@/components/admin/SubmitButton";
import { CATS, METRICS, SUBS } from "@/lib/content";
import { duracaoDoVideo, imagemParaWebp, medidaDoVideo, posterDoVideo } from "@/lib/imagem";
import { fotosDe, type Midia } from "@/lib/midias";
import { enviarArquivo } from "@/lib/envio";
import { slugify, sugerirTitulo } from "@/lib/titulo";
import { saveProject } from "../../actions";
import { confirmarUpload, imagemDoVideo, pedirUpload, slugExiste } from "./media-actions";
import QuadroDoVideo from "./QuadroDoVideo";
import EscolheMarca, { type OpcaoMarca } from "@/components/admin/EscolheMarca";

export type EditorProject = {
  id: string; status: string; slug: string; title: string; number: string; year: string; client: string;
  category: string; subgroup: string; role: string; description: string; ficha: string; video_url: string;
  cover_url: string; clip_url: string; stills: string[]; midias: Midia[]; sort_order: string; featured: boolean;
  results: Record<string, number | string>; tituloOriginal: string; bloqueado: boolean;
  agencia: string; produtora: string;
  /** "auto" = segue a detectada no vídeo; "h"/"v" = escolhida à mão (o worker não troca). */
  orientacao: "auto" | "h" | "v"; video_w: number | null; video_h: number | null;
  /** false = migration 0028 ainda não rodou (o campo aparece desativado). */
  orientacaoNoBanco: boolean;
};

const NOME_ORIENTACAO = { h: "Horizontal", v: "Vertical" } as const;
const orientacaoDe = (w?: number | null, h?: number | null): "h" | "v" | null => (w && h ? (h > w ? "v" : "h") : null);

export type OpcoesMarca = { clientes: OpcaoMarca[]; agencias: OpcaoMarca[] };

type Msg = { tipo: "ok" | "erro"; texto: string } | null;

export default function Editor({ p, opcoes }: { p: EditorProject; opcoes: OpcoesMarca }) {
  const [title, setTitle] = useState(p.title);
  const [slug, setSlug] = useState(p.slug);
  const [slugAuto, setSlugAuto] = useState(!p.slug || p.slug.startsWith("base-"));
  const [slugRepetido, setSlugRepetido] = useState(false);
  const [category, setCategory] = useState(p.category);
  const [description, setDescription] = useState(p.description);
  const [video, setVideo] = useState(p.video_url);
  const [cover, setCover] = useState(p.cover_url);
  const [clip, setClip] = useState(p.clip_url);
  const [orientacao, setOrientacao] = useState(p.orientacao);
  // clipe enviado à mão: o navegador lê a medida (serve de orientação quando o worker ainda não detectou nada)
  const [clipDims, setClipDims] = useState<{ w: number; h: number } | null>(null);
  const detectada = orientacaoDe(p.video_w, p.video_h) ?? orientacaoDe(clipDims?.w, clipDims?.h);
  const [midias, setMidias] = useState<Midia[]>(p.midias);
  const stills = fotosDe(midias);
  const [dirty, setDirty] = useState(false);
  const [enviando, setEnviando] = useState<string | null>(null);
  const [msg, setMsg] = useState<Msg>(null);
  const [arrasta, setArrasta] = useState<number | null>(null);
  const salvando = useRef(false);
  const mudar = useCallback(() => setDirty(true), []);
  // trocar o título leva o endereço junto, enquanto ele não foi mexido à mão (nunca muda sozinho ao abrir a página)
  const mudaTitulo = useCallback((t: string) => { setTitle(t); if (slugAuto && t.trim()) setSlug(slugify(t)); }, [slugAuto]);

  const det = useMemo(() => (video.trim() ? detect(video.trim()) : null), [video]);
  const itens = [
    { id: "campo-video", label: "Link do projeto final", ok: Boolean(det) },
    { id: "campo-capa", label: "Capa", ok: Boolean(cover) },
    { id: "campo-categoria", label: "Categoria", ok: Boolean(category) },
    { id: "campo-titulo", label: "Título público", ok: Boolean(title.trim()) && title.trim() !== p.tituloOriginal },
    { id: "campo-descricao", label: "Descrição", ok: Boolean(description.trim()) },
  ];
  const falta = itens.filter(i => !i.ok);
  const sugestao = useMemo(() => sugerirTitulo(p.tituloOriginal || p.title), [p.tituloOriginal, p.title]);

  // avisa ao sair com alterações não salvas
  useEffect(() => {
    if (!dirty) return;
    const f = (e: BeforeUnloadEvent) => { if (!salvando.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", f);
    return () => window.removeEventListener("beforeunload", f);
  }, [dirty]);

  // celular: um bloco por vez (começa só com o primeiro aberto)
  useEffect(() => {
    if (!window.matchMedia("(max-width:700px)").matches) return;
    document.querySelectorAll<HTMLDetailsElement>(".ed-block[data-ed]").forEach((d, i) => { d.open = i === 0; });
  }, []);
  function umPorVez(e: React.SyntheticEvent<HTMLDetailsElement>) {
    const d = e.currentTarget;
    if (!d.open || !window.matchMedia("(max-width:700px)").matches) return;
    document.querySelectorAll<HTMLDetailsElement>(".ed-block[data-ed]").forEach(o => { if (o !== d) o.open = false; });
  }

  // "Usar sugestão" (botão do lado de fora do formulário)
  useEffect(() => {
    const f = (e: Event) => {
      const d = (e as CustomEvent<{ title?: string | null; description?: string | null }>).detail;
      if (d.title) mudaTitulo(d.title);
      if (d.description) setDescription(d.description);
      setDirty(true);
    };
    window.addEventListener("usar-sugestao", f);
    return () => window.removeEventListener("usar-sugestao", f);
  }, [mudaTitulo]);

  // slug: acompanha o título enquanto não for mexido à mão; avisa se já existe
  useEffect(() => {
    if (!slug || slug === p.slug) { setSlugRepetido(false); return; }   // o endereço atual já é deste projeto
    const t = setTimeout(() => { slugExiste(slug, p.id).then(setSlugRepetido).catch(() => {}); }, 500);
    return () => clearTimeout(t);
  }, [slug, p.id, p.slug]);

  function vaiPara(id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    const d = el.closest("details"); if (d) d.open = true;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => (el.matches("input,textarea,select,button") ? el : el.querySelector<HTMLElement>("input,textarea,select,button"))?.focus({ preventScroll: true }), 350);
  }

  async function enviar(kind: "capa" | "still" | "clipe" | "video", blob: Blob, ext: string): Promise<string> {
    const r = await pedirUpload(p.id, kind, ext);
    if (!r.ok) throw new Error(r.erro);
    await enviarArquivo(r, blob, blob.type);
    const c = await confirmarUpload(p.id, r.path);
    if (!c.ok) throw new Error(c.erro);
    return c.url;
  }
  async function tarefa(nome: string, fn: () => Promise<void>) {
    setMsg(null); setEnviando(nome);
    try { await fn(); setDirty(true); } catch (e) { setMsg({ tipo: "erro", texto: e instanceof Error ? e.message : "Algo deu errado." }); }
    setEnviando(null);
  }

  const subirCapa = (f: File | undefined) => f && tarefa("Enviando a capa…", async () => {
    const { blob, ext } = await imagemParaWebp(f, 1600);
    setCover(await enviar("capa", blob, ext));
    setMsg({ tipo: "ok", texto: "Capa enviada (convertida e reduzida). Clique em Salvar rascunho para guardar." });
  });
  const capaDoVideo = () => tarefa("Buscando a imagem do vídeo…", async () => {
    const r = await imagemDoVideo(video.trim());
    if (!r.ok) throw new Error(r.erro);
    const { blob, ext } = await imagemParaWebp(await (await fetch(r.dataUrl)).blob(), 1600);
    setCover(await enviar("capa", blob, ext));
    setMsg({ tipo: "ok", texto: "Capa criada a partir do vídeo. Clique em Salvar rascunho para guardar." });
  });
  const capaDoQuadro = (b: Blob) => tarefa("Criando a capa do quadro…", async () => {
    const { blob, ext } = await imagemParaWebp(b, 1600);
    setCover(await enviar("capa", blob, ext));
    setMsg({ tipo: "ok", texto: "Capa criada com o quadro escolhido. Clique em Salvar rascunho para guardar." });
  });
  const fontesQuadro = [
    ...(clip ? [{ nome: "Clipe do projeto", url: clip }] : []),
    ...(/\.(mp4|webm|mov|m4v)(\?|$)/i.test(video.trim()) ? [{ nome: "Vídeo do link", url: video.trim() }] : []),
  ];
  const subirClipe = (f: File | undefined) => f && tarefa("Enviando o clipe…", async () => {
    if (f.type !== "video/mp4" && !/\.mp4$/i.test(f.name)) throw new Error("O clipe precisa ser um arquivo .mp4.");
    if (f.size > 50 * 1048576) throw new Error(`Este arquivo tem ${(f.size / 1048576).toFixed(1)} MB e o máximo é 50 MB. Exporte até 10 segundos em 1080p (H.264, sem som) e envie de novo.`);
    const s = await duracaoDoVideo(f);
    if (s > 10.1) throw new Error(`Este clipe tem ${s.toFixed(1)} s e o máximo é 10 s. Corte o vídeo e envie de novo.`);
    const dims = await medidaDoVideo(f).catch(() => null);
    setClip(await enviar("clipe", f, "mp4"));
    setClipDims(dims);
    setMsg({ tipo: "ok", texto: `Clipe enviado${dims ? ` (${dims.w}×${dims.h}, ${dims.h > dims.w ? "vertical" : "horizontal"})` : ""}. Clique em Salvar rascunho para guardar.` });
  });
  // Fotos e vídeos juntos (ex.: um carrossel do Instagram baixado): cada foto vira webp; cada vídeo sobe inteiro, com uma capa tirada dele.
  const subirMidias = (fs: FileList | null) => fs?.length && tarefa("Enviando mídias…", async () => {
    const lista = Array.from(fs).filter(f => f.type.startsWith("image/") || f.type.startsWith("video/") || /\.(mov|mp4|m4v|webm)$/i.test(f.name));
    const pulados: string[] = [];
    for (const [i, f] of lista.entries()) {
      setEnviando(`Enviando ${i + 1} de ${lista.length}…`);
      if (f.type.startsWith("image/")) {
        const { blob, ext } = await imagemParaWebp(f, 1600);
        const url = await enviar("still", blob, ext);
        setMidias(m => [...m, { tipo: "foto", url, home: true }]);
        continue;
      }
      if (f.size > 300 * 1048576) { pulados.push(`${f.name} (${(f.size / 1048576).toFixed(0)} MB, máximo 300 MB)`); continue; }
      const ext = (f.name.match(/\.(mp4|mov|m4v|webm)$/i)?.[1] ?? "mp4").toLowerCase();
      let poster: string | null = null;
      try { const { blob, ext: pe } = await imagemParaWebp(await posterDoVideo(f), 1280); poster = await enviar("still", blob, pe); } catch { /* sem capa: o navegador mostra o 1º quadro */ }
      const url = await enviar("video", f, ext);
      setMidias(m => [...m, { tipo: "video", url, poster }]);
    }
    setMsg({ tipo: pulados.length ? "erro" : "ok", texto: pulados.length
      ? `Ficaram de fora: ${pulados.join(", ")}. O resto foi enviado; clique em Salvar rascunho.`
      : "Mídias enviadas. Marque o que vai para a home e clique em Salvar rascunho." });
  });
  const mover = (de: number, para: number) => { if (para < 0 || para >= midias.length) return; setMidias(s => { const n = [...s]; n.splice(para, 0, n.splice(de, 1)[0]); return n; }); setDirty(true); };
  const mudaMidia = (i: number, patch: Partial<Midia>) => { setMidias(s => s.map((m, j) => (j === i ? { ...m, ...patch } : m))); setDirty(true); };

  const bloqueado = p.bloqueado;
  const publicado = p.status === "publicado";
  const ocupado = Boolean(enviando);

  return (
    <form action={saveProject} className="ed" onChange={mudar} onSubmit={() => { salvando.current = true; }}>
      <input type="hidden" name="id" value={p.id} />
      <input type="hidden" name="cover_url" value={cover} /><input type="hidden" name="cover_url_orig" value={p.cover_url} />
      <input type="hidden" name="clip_mp4_url" value={clip} /><input type="hidden" name="clip_mp4_url_orig" value={p.clip_url} />
      <input type="hidden" name="stills" value={stills.join("\n")} />
      <input type="hidden" name="midias" value={JSON.stringify(midias)} />
      <input type="hidden" name="ficha_tecnica_orig" value={p.ficha} />
      <input type="hidden" name="orientation_mode_orig" value={p.orientacao} />
      {p.video_w && p.video_h ? <><input type="hidden" name="video_w" value={p.video_w} /><input type="hidden" name="video_h" value={p.video_h} /></>
        : clipDims && <><input type="hidden" name="clip_w" value={clipDims.w} /><input type="hidden" name="clip_h" value={clipDims.h} /></>}

      {/* 1 · Checklist (sempre visível) */}
      <div className="ed-check" role="region" aria-label="O que falta para publicar">
        <ul>
          {itens.map(i => (
            <li key={i.id} className={i.ok ? "ok" : "falta"}>
              {i.ok ? <span>✓ {i.label}</span> : <button type="button" onClick={() => vaiPara(i.id)}>✗ {i.label}</button>}
            </li>
          ))}
        </ul>
        <div className="ed-check-btns">
          <SubmitButton className="btn" name="intent" value="save" pendingText="Salvando…" disabled={ocupado}>{publicado ? "Salvar alterações" : "Salvar rascunho"}</SubmitButton>
          <SubmitButton className="btn ghost" name="intent" value="preview" pendingText="Abrindo…" disabled={ocupado} title="Salva e abre a página como o público vai ver">Ver como fica</SubmitButton>
          {publicado
            ? <SubmitButton className="btn ghost" name="intent" value="unpublish" disabled={ocupado}>Despublicar</SubmitButton>
            : <SubmitButton className="btn primary" name="intent" value="publish" pendingText="Publicando…"
                disabled={ocupado || falta.length > 0 || bloqueado}
                title={falta.length ? `Falta: ${falta.map(i => i.label).join(", ")}` : bloqueado ? "Espere o processamento terminar." : undefined}>Publicar</SubmitButton>}
        </div>
        {dirty && <small className="ed-dirty">Alterações ainda não salvas.</small>}
        {enviando && <small className="mute">{enviando}</small>}
        {msg && <small className={msg.tipo === "ok" ? "adm-ok" : "adm-err"} role="alert">{msg.texto}</small>}
      </div>

      {/* 2 · Projeto final */}
      <details className="ed-block" data-ed open onToggle={umPorVez}>
        <summary><span>1</span> Projeto final <em>o mais importante</em></summary>
        <div className="ed-body">
          <label htmlFor="campo-video">Link do projeto final
            <input id="campo-video" name="video_url" type="url" inputMode="url" value={video} onChange={e => setVideo(e.target.value)}
                   placeholder="Cole o link — YouTube, Vimeo, Instagram, Google Drive ou Frame.io" />
          </label>
          {det && <span className="link-tag" style={{ justifySelf: "start" }}>{det.name}</span>}
          {video.trim() && !det && <small className="adm-err">Isso não parece um link (comece com https://).</small>}
          {det?.warn && <small className="op-warn">{det.warn}</small>}
          {det?.embed && <div className="video link-prev"><iframe src={det.embed} title="Prévia do vídeo" allowFullScreen loading="lazy" /></div>}
          {det && !det.embed && <small className="mute">Sem prévia para este tipo de link — ele fica salvo e é aberto pelo visitante.</small>}
          <small className="mute">O vídeo completo fica no YouTube/Vimeo. Nunca suba vídeo grande no site. Para trocar a fonte (YouTube, Vimeo, Drive, Frame.io…), cole o novo link e salve.</small>
          {det && <button type="button" className="btn" disabled={ocupado} onClick={capaDoVideo}>Usar a imagem deste vídeo como capa</button>}
        </div>
      </details>

      {/* 3 · Mídia */}
      <details className="ed-block" data-ed open onToggle={umPorVez}>
        <summary><span>2</span> Mídia</summary>
        <div className="ed-body">
          <div id="campo-capa" tabIndex={-1} className="ed-sub">
            <b>Capa</b>
            <div className="ed-cover">{cover
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={cover} alt="Capa atual" /> : <span>Sem capa</span>}</div>
            <div className="ed-row">
              <label className="btn primary ed-file">{cover ? "Trocar a capa" : "Subir imagem"}
                <input type="file" accept="image/*" hidden disabled={ocupado} onChange={e => { subirCapa(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              {cover && <button type="button" className="btn ghost" onClick={() => { setCover(""); setDirty(true); }}>Remover</button>}
            </div>
            <small className="mute">A imagem é convertida para webp e reduzida para no máximo 1600 px automaticamente.</small>
            <details className="ed-quadro-box">
              <summary>Capa de um momento do vídeo</summary>
              <QuadroDoVideo fontes={fontesQuadro} onQuadro={capaDoQuadro} ocupado={ocupado} />
            </details>
          </div>

          <div className="ed-sub">
            <b>Clipe de capa <em>(opcional)</em></b>
            {clip && <video src={clip} muted loop playsInline autoPlay controls={false} className="ed-clip" />}
            <div className="ed-row">
              <label className="btn ed-file">{clip ? "Trocar o clipe" : "Subir clipe .mp4"}
                <input type="file" accept="video/mp4,.mp4" hidden disabled={ocupado} onChange={e => { subirClipe(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              {clip && <button type="button" className="btn ghost" onClick={() => { setClip(""); setDirty(true); }}>Remover</button>}
            </div>
            <small className="mute">Até 10 s e até 50 MB, um único .mp4 (1080p, sem som). Arquivo maior é recusado.</small>
          </div>

          <div className="ed-sub">
            <b>Orientação do vídeo</b>
            <label htmlFor="campo-orientacao" className="sr-only">Orientação do vídeo</label>
            <select id="campo-orientacao" name="orientation_mode" value={orientacao} disabled={!p.orientacaoNoBanco}
                    onChange={e => setOrientacao(e.target.value as EditorProject["orientacao"])}>
              <option value="auto">Automática{detectada ? ` — ${NOME_ORIENTACAO[detectada].toLowerCase()} (detectada)` : " — ainda não detectada"}</option>
              <option value="h">Horizontal (escolhida à mão)</option>
              <option value="v">Vertical (escolhida à mão)</option>
            </select>
            <small className="mute">
              {p.video_w && p.video_h
                ? <>Detectada no vídeo de origem: <b>{NOME_ORIENTACAO[orientacaoDe(p.video_w, p.video_h)!]}</b> · {p.video_w}×{p.video_h}. </>
                : clipDims ? <>Lida no clipe enviado: <b>{NOME_ORIENTACAO[orientacaoDe(clipDims.w, clipDims.h)!]}</b> · {clipDims.w}×{clipDims.h}. </>
                : <>Ainda não detectada: aparece depois da thumb automática (ou ao enviar um clipe). </>}
              A thumb e a capa automáticas saem sempre na proporção original do vídeo, sem cortes. A escolha à mão só diz ao site
              como exibir o projeto e nunca é trocada pelo sistema.
            </small>
            {!p.orientacaoNoBanco && <small className="op-warn">Rode a migration 0028 no Supabase para guardar a orientação.</small>}
            {orientacao !== "auto" && detectada && orientacao !== detectada &&
              <small className="op-warn">Atenção: o vídeo é {NOME_ORIENTACAO[detectada].toLowerCase()}, mas você escolheu {NOME_ORIENTACAO[orientacao].toLowerCase()}.</small>}
          </div>

          <div className="ed-sub">
            <b>Fotos e vídeos de bastidor <em>({midias.length})</em></b>
            <ul className="ed-stills ed-midias">
              {midias.map((m, i) => (
                <li key={m.url} draggable onDragStart={() => setArrasta(i)} onDragOver={e => e.preventDefault()}
                    onDrop={() => { if (arrasta !== null) mover(arrasta, i); setArrasta(null); }} className={arrasta === i ? "arrasta" : ""}>
                  {m.tipo === "video"
                    ? (m.poster
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={m.poster} alt={`Vídeo ${i + 1}`} />
                      : <video src={m.url} muted preload="metadata" />)
                    // eslint-disable-next-line @next/next/no-img-element
                    : <img src={m.url} alt={`Foto ${i + 1}`} />}
                  {m.tipo === "video" && <span className="ed-badge">vídeo</span>}
                  <span className="ed-ord">
                    <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => mover(i, i - 1)}>↑</button>
                    <button type="button" aria-label="Descer" disabled={i === midias.length - 1} onClick={() => mover(i, i + 1)}>↓</button>
                    <button type="button" aria-label="Remover" onClick={() => { setMidias(x => x.filter((_, j) => j !== i)); setDirty(true); }}>✕</button>
                  </span>
                  {m.tipo === "foto" && (
                    <label className="ed-home" title="Também aparece na galeria da home e do Sobre">
                      <input type="checkbox" checked={m.home !== false} onChange={e => mudaMidia(i, { home: e.target.checked })} /> Home
                    </label>
                  )}
                </li>
              ))}
            </ul>
            <label className="btn ed-file">Subir fotos e vídeos
              <input type="file" accept="image/*,video/*,.mov,.mp4,.m4v,.webm" multiple hidden disabled={ocupado} onChange={e => { subirMidias(e.target.files); e.target.value = ""; }} />
            </label>
            <small className="mute">Pode subir um carrossel inteiro de uma vez (fotos e vídeos juntos, vídeo até 300 MB). Tudo entra na galeria do projeto,
              intercalado com o texto; desmarque “Home” nas fotos que devem ficar só dentro do projeto. Arraste ou use as setas para mudar a ordem.</small>
          </div>
        </div>
      </details>

      {/* 4 · Textos do site */}
      <details className="ed-block" data-ed open onToggle={umPorVez}>
        <summary><span>3</span> Textos do site</summary>
        <div className="ed-body">
          <label htmlFor="campo-titulo">Título público
            <input id="campo-titulo" name="title" value={title} onChange={e => mudaTitulo(e.target.value)} />
          </label>
          {sugestao && sugestao !== title && (
            <button type="button" className="btn ghost" onClick={() => { mudaTitulo(sugestao); setDirty(true); }}>Sugestão: “{sugestao}” — usar</button>
          )}
          <label>Endereço (slug)
            <input name="slug" value={slug} onChange={e => { setSlug(slugify(e.target.value)); setSlugAuto(false); }} />
          </label>
          <small className="mute">aquilaoliveira.com/projeto/{slug || "…"}</small>
          {slugRepetido && <small className="adm-err">Já existe outro projeto com este endereço. Mude o título ou o endereço.</small>}
          <div className="row2">
            <EscolheMarca name="client" label="Cliente" opcoes={opcoes.clientes} inicial={p.client} placeholder="Escolha ou digite um novo" onChange={mudar} />
            <label>Ano<input name="year" defaultValue={p.year} inputMode="numeric" /></label>
          </div>
          <div className="row2">
            <EscolheMarca name="agencia" label="Agência" opcoes={opcoes.agencias} inicial={p.agencia} placeholder="Escolha ou digite uma nova" onChange={mudar} />
            <EscolheMarca name="produtora" label="Produtora (contratante)" opcoes={opcoes.agencias} inicial={p.produtora} placeholder="Escolha ou digite uma nova" onChange={mudar} />
          </div>
          <div className="row2">
            <label htmlFor="campo-categoria">Categoria
              <select id="campo-categoria" name="category" value={category} onChange={e => setCategory(e.target.value)}>
                <option value="">—</option>
                {Object.entries(CATS).filter(([k]) => k !== "todos").map(([k, v]) => <option key={k} value={k} disabled={k === "politica" && category !== "politica"}>{k === "politica" ? `${v} (desativada)` : v}</option>)}
              </select>
            </label>
            <label>Grupo
              <select name="subgroup" defaultValue={p.subgroup}>
                <option value="">—</option>
                {Object.entries(SUBS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <label>Função / serviços<input name="role" defaultValue={p.role} placeholder="Direção, edição, motion…" /></label>
          <label htmlFor="campo-descricao">Descrição <small>(texto da página — linha em branco separa parágrafos)</small>
            <textarea id="campo-descricao" name="description" rows={5} value={description} onChange={e => setDescription(e.target.value)} />
          </label>
          <label>Ficha técnica <small>(uma linha por item — ex.: Direção: Áquila)</small>
            <textarea name="ficha_tecnica" rows={4} defaultValue={p.ficha} />
          </label>
          <div className="row2">
            <label>Nº do portfólio<input name="number" defaultValue={p.number} placeholder="03.12" /></label>
            <label>Ordem<input name="sort_order" type="number" defaultValue={p.sort_order} /></label>
          </div>
          <label className="check ed-check-box"><input type="checkbox" name="featured" defaultChecked={p.featured} /> Destaque na Home</label>
          <details className="ed-mini">
            <summary>Resultados (opcional)</summary>
            <div className="row4">
              {METRICS.map(([k, label]) => <label key={k}>{label}<input name={`r_${k}`} type="number" min={0} defaultValue={p.results[k] ?? ""} /></label>)}
            </div>
            <label>Fonte<input name="r_fonte" defaultValue={String(p.results.fonte ?? "")} placeholder="YouTube, Instagram do cliente…" /></label>
          </details>
        </div>
      </details>
      <p className="ed-voltar"><Link href="/admin" className="cap">← Projetos</Link></p>
    </form>
  );
}
