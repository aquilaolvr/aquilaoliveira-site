"use client";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { camposDe, CAMPOS_QUADRO, chaveExtra, resumo, rotuloValor, VALORES, type Valor } from "@/lib/quadro";
import { salvarCelula, salvarObrigatorios } from "../planilha/actions";
import { apagarComentario, comentar, salvarExtras, salvarOrdem, salvarStatus, selecionar } from "./actions";

export type LinhaQ = Record<string, unknown> & {
  id: string; title: string | null; client: string | null; year: string | null; cover_url: string | null; status: string;
  selecionado?: boolean; quadro_status?: Record<string, string> | null; quadro_ordem?: number | null; observacao?: string | null;
};
export type Com = { id: number; project_id: string; autor: string; texto: string; criado_em: string };

const quando = (d: string) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Bahia", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const OCULTAS = "qd-ocultas";

/** O quadro como planilha: uma linha por projeto, uma coluna por item, cada célula com o valor (auto ou à mão). */
export default function QuadroTabela({ linhas, obrigatorios, extras, coms }:
  { linhas: LinhaQ[]; obrigatorios: string[]; extras: string[]; coms: Record<string, Com[]> }) {
  const [rows, setRows] = useState(linhas);
  const [obrig, setObrig] = useState(obrigatorios);
  const [cols, setCols] = useState(extras);
  const [ocultas, setOcultas] = useState<string[]>(["ano", "funcao"]);
  const [soFalta, setSoFalta] = useState(false);
  const [cfg, setCfg] = useState(false);
  const [nova, setNova] = useState("");
  const [msg, setMsg] = useState("");
  const [, start] = useTransition();

  useEffect(() => setRows(linhas), [linhas]);
  useEffect(() => { try { const o = localStorage.getItem(OCULTAS); if (o) setOcultas(JSON.parse(o)); } catch {} }, []);
  const mudaOcultas = (v: string[]) => { setOcultas(v); try { localStorage.setItem(OCULTAS, JSON.stringify(v)); } catch {} };

  const todasCols = [...CAMPOS_QUADRO.map(c => ({ key: c.key, label: c.label })), ...cols.map(n => ({ key: chaveExtra(n), label: n }))];
  const visiveis = todasCols.filter(c => !ocultas.includes(c.key));

  const lista = useMemo(() => rows
    .map(r => { const campos = camposDe(r as never, obrig, cols); return { r, campos, res: resumo(campos), por: Object.fromEntries(campos.map(c => [c.key, c])) }; })
    .filter(x => !soFalta || x.campos.some(c => c.cor !== "ok"))
    .sort((a, b) => (a.r.quadro_ordem ?? 1e9) - (b.r.quadro_ordem ?? 1e9) || String(a.r.title).localeCompare(String(b.r.title), "pt-BR")),
  [rows, obrig, cols, soFalta]);

  const avisa = (res: { ok: boolean; erro?: string }, ok = "Salvo.") => setMsg(res.ok ? ok : res.erro ?? "Erro ao salvar.");
  const troca = (id: string, patch: Partial<LinhaQ>) => setRows(rs => rs.map(x => (x.id === id ? { ...x, ...patch } : x)));

  function status(r: LinhaQ, key: string, v: string) {
    const valor = v === "" ? null : v;
    const st = { ...(r.quadro_status ?? {}) };
    if (valor === null) delete st[key]; else st[key] = valor;
    const antes = r.quadro_status;
    troca(r.id, { quadro_status: st });
    start(async () => { const res = await salvarStatus(r.id, key, valor); if (!res.ok) troca(r.id, { quadro_status: antes }); avisa(res); });
  }
  function ordem(r: LinhaQ, v: string) {
    const n = v.trim() === "" ? null : Number(v);
    if (n === (r.quadro_ordem ?? null)) return;
    troca(r.id, { quadro_ordem: n });
    start(async () => avisa(await salvarOrdem(r.id, n)));
  }
  function obs(r: LinhaQ, v: string) {
    if (v.trim() === (r.observacao ?? "").trim()) return;
    troca(r.id, { observacao: v });
    start(async () => avisa(await salvarCelula(r.id, "observacao", v)));
  }
  function alternaObrig(k: string) {
    const novo = obrig.includes(k) ? obrig.filter(x => x !== k) : [...obrig, k];
    setObrig(novo);
    start(async () => avisa(await salvarObrigatorios(novo), "Configuração salva."));
  }
  function mudaExtras(novo: string[]) {
    setCols(novo);
    start(async () => avisa(await salvarExtras(novo), "Colunas salvas."));
  }
  const prontos = lista.filter(x => x.res.pronto).length;

  return (
    <div className="qt">
      <div className="pl-bar">
        <span><b>{prontos}</b> de {rows.length} prontos</span>
        <label className="ct-check"><input type="checkbox" checked={soFalta} onChange={e => setSoFalta(e.target.checked)} /> Só o que tem pendência</label>
        <button className="btn ghost sm" onClick={() => setCfg(v => !v)}>{cfg ? "Fechar" : "Configurar colunas"}</button>
        <span className="mute pl-msg" role="status">{msg}</span>
      </div>

      {cfg && (
        <div className="pl-cfg">
          <div><b>Colunas visíveis</b>
            {todasCols.map(c => <label key={c.key}><input type="checkbox" checked={!ocultas.includes(c.key)}
              onChange={() => mudaOcultas(ocultas.includes(c.key) ? ocultas.filter(x => x !== c.key) : [...ocultas, c.key])} />{c.label}</label>)}
          </div>
          <div><b>Obrigatórias (vermelho se faltar)</b>
            {todasCols.map(c => <label key={c.key}><input type="checkbox" checked={obrig.includes(c.key)} onChange={() => alternaObrig(c.key)} />{c.label}</label>)}
          </div>
          <div><b>Colunas extras</b>
            {cols.map(n => (
              <label key={n} className="qt-extra">{n}<button type="button" className="qd-x" onClick={() => mudaExtras(cols.filter(x => x !== n))}>remover</button></label>
            ))}
            <form className="qt-nova" onSubmit={e => { e.preventDefault(); if (nova.trim()) { mudaExtras([...cols, nova.trim()]); setNova(""); } }}>
              <input value={nova} onChange={e => setNova(e.target.value)} placeholder="Ex.: Legenda, Aprovação do cliente" maxLength={40} />
              <button className="btn sm">Adicionar</button>
            </form>
          </div>
        </div>
      )}

      <div className="pl-wrap">
        <table className="pl-tab qt-tab">
          <thead>
            <tr>
              <th className="qt-ordem">Ordem</th>
              <th className="qt-proj">Projeto</th>
              {visiveis.map(c => <th key={c.key}>{c.label}{obrig.includes(c.key) && <span className="qt-obr" title="Obrigatória">*</span>}</th>)}
              <th className="qt-obs">O que falta</th>
              <th>Conversa</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista.map(({ r, por, res }) => (
              <tr key={r.id} className={res.pronto ? "is-pronto" : ""}>
                <td className="qt-ordem"><input type="number" defaultValue={r.quadro_ordem ?? ""} onBlur={e => ordem(r, e.target.value)} aria-label="Ordem" /></td>
                <td className="qt-proj">
                  <div className="qt-proj-in">
                    {r.cover_url ? <img src={r.cover_url} alt="" loading="lazy" /> : <span className="db-semcapa" />}
                    <span>
                      <Link href={`/admin/projetos/${r.id}`}>{r.title || "(sem título)"}</Link>
                      <small className="mute">{[r.client, r.year].filter(Boolean).join(" · ") || "—"}{r.status !== "publicado" ? ` · ${r.status}` : ""}</small>
                    </span>
                  </div>
                </td>
                {visiveis.map(c => {
                  const campo = por[c.key];
                  if (!campo) return <td key={c.key} />;
                  return (
                    <td key={c.key}>
                      <select className={`qt-pill st-${campo.valor}${campo.auto ? " is-auto" : ""}`} value={campo.auto ? "" : campo.valor}
                        onChange={e => status(r, c.key, e.target.value)} title={campo.dica ?? (campo.auto ? "Automático" : "Marcado à mão")} aria-label={`${c.label}: ${rotuloValor(campo.valor)}`}>
                        <option value="">{rotuloValor(campo.valor as Valor)} · auto</option>
                        {VALORES.map(v => <option key={v.v} value={v.v}>{v.label}</option>)}
                      </select>
                    </td>
                  );
                })}
                <td className="qt-obs"><textarea rows={2} defaultValue={r.observacao ?? ""} onBlur={e => obs(r, e.target.value)} placeholder="Recado para o time…" maxLength={1000} /></td>
                <td>
                  <details className="qt-conv">
                    <summary>💬 {coms[r.id]?.length ?? 0}</summary>
                    <div className="qt-conv-box">
                      <ul>
                        {(coms[r.id] ?? []).map(c => (
                          <li key={c.id}>
                            <small className="mute">{c.autor.split("@")[0]} · {quando(c.criado_em)}</small>
                            <p>{c.texto}</p>
                            <form action={apagarComentario.bind(null, c.id)}><button className="qd-x">apagar</button></form>
                          </li>
                        ))}
                        {!(coms[r.id]?.length) && <li className="mute">Sem comentários ainda.</li>}
                      </ul>
                      <form action={comentar.bind(null, r.id)} className="qd-novo">
                        <textarea name="texto" rows={2} maxLength={1000} required placeholder="Comentário para o time…" />
                        <button className="btn sm">Comentar</button>
                      </form>
                    </div>
                  </details>
                </td>
                <td>
                  <form action={selecionar.bind(null, r.id, false)}><button className="qd-x" title="Volta para o banco">tirar</button></form>
                </td>
              </tr>
            ))}
            {lista.length === 0 && <tr><td colSpan={visiveis.length + 5} className="mute">Nada pendente.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
