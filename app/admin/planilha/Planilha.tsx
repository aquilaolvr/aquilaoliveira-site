"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { camposDe, CAMPOS_QUADRO, type Cor } from "@/lib/quadro";
import { categoriasDe, nomeDe, type Cat } from "@/lib/tags";
import type { Project } from "@/lib/types";
import { salvarCelula, salvarObrigatorios } from "./actions";

export type Linha = Record<string, unknown> & { id: string; title: string | null; cover_url: string | null; status: string };

type Col = { key: string; label: string; campo?: string; tipo: "texto" | "longo" | "cat" | "bool" | "multi"; larg: number };
const COLS: Col[] = [
  { key: "selecionado", label: "No quadro", tipo: "bool", larg: 80 },
  { key: "title", label: "Título", campo: "titulo", tipo: "texto", larg: 240 },
  { key: "client", label: "Cliente", campo: "cliente", tipo: "texto", larg: 170 },
  { key: "year", label: "Ano", campo: "ano", tipo: "texto", larg: 70 },
  { key: "category", label: "Categoria", campo: "categoria", tipo: "cat", larg: 190 },
  { key: "categorias", label: "Categorias e setores", tipo: "multi", larg: 240 },
  { key: "role", label: "Função", campo: "funcao", tipo: "texto", larg: 220 },
  { key: "description", label: "Descrição", campo: "descricao", tipo: "longo", larg: 320 },
  { key: "video_url", label: "Conteúdo (link)", campo: "conteudo", tipo: "texto", larg: 240 },
  { key: "ficha_tecnica", label: "Ficha técnica", campo: "ficha", tipo: "longo", larg: 260 },
  { key: "thumb_reprovada", label: "Thumb reprovada", campo: "thumb", tipo: "bool", larg: 100 },
  { key: "observacao", label: "Observação", tipo: "longo", larg: 280 },
];
const CATS = [["", "—"], ["tv", "Televisão e videoclipes"], ["eventos", "Aftermovies e eventos"], ["publicidade", "Publicidade e institucional"]];

export default function Planilha({ linhas, obrigatorios, cats }: { linhas: Linha[]; obrigatorios: string[]; cats: Cat[] }) {
  const [rows, setRows] = useState(linhas);
  const [obrig, setObrig] = useState(obrigatorios);
  const [visiveis, setVisiveis] = useState(COLS.map(c => c.key));
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "quadro" | "publicado" | "falta">("todos");
  const [cfg, setCfg] = useState(false);
  const [msg, setMsg] = useState("");
  const [, start] = useTransition();

  const cores = (r: Linha) => Object.fromEntries(camposDe(r as never, obrig).map(c => [c.key, c.cor])) as Record<string, Cor>;
  const lista = useMemo(() => rows.filter(r => {
    if (q && !`${r.title} ${r.client}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (filtro === "quadro") return Boolean(r.selecionado);
    if (filtro === "publicado") return r.status === "publicado";
    if (filtro === "falta") return camposDe(r as never, obrig).some(c => c.cor === "falta");
    return true;
  }), [rows, q, filtro, obrig]);

  function salvar(r: Linha, campo: string, valor: string | boolean | string[] | null) {
    const antigo = r[campo];
    if (!Array.isArray(valor) && ((antigo ?? "") === valor || (antigo == null && valor === ""))) return;
    setRows(rs => rs.map(x => (x.id === r.id ? { ...x, [campo]: valor === "" ? null : valor } : x)));
    start(async () => {
      const res = await salvarCelula(r.id, campo, valor);
      if (!res.ok) { setRows(rs => rs.map(x => (x.id === r.id ? { ...x, [campo]: antigo } : x))); setMsg(res.erro ?? "Erro ao salvar."); }
      else setMsg("Salvo.");
    });
  }
  function alternaObrig(k: string) {
    const novo = obrig.includes(k) ? obrig.filter(x => x !== k) : [...obrig, k];
    setObrig(novo);
    start(async () => { const res = await salvarObrigatorios(novo); setMsg(res.ok ? "Configuração salva." : res.erro ?? "Erro."); });
  }

  return (
    <div className="pl">
      <div className="pl-bar">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar por título ou cliente" />
        <select value={filtro} onChange={e => setFiltro(e.target.value as typeof filtro)}>
          <option value="todos">Todos ({rows.length})</option><option value="quadro">No quadro</option>
          <option value="publicado">Publicados</option><option value="falta">Com obrigatório faltando</option>
        </select>
        <button className="btn ghost sm" onClick={() => setCfg(v => !v)}>{cfg ? "Fechar" : "Configurar"}</button>
        <span className="mute pl-msg" role="status">{msg}</span>
      </div>

      {cfg && (
        <div className="pl-cfg">
          <div><b>Colunas visíveis</b>
            {COLS.map(c => <label key={c.key}><input type="checkbox" checked={visiveis.includes(c.key)} onChange={() => setVisiveis(v => v.includes(c.key) ? v.filter(x => x !== c.key) : [...v, c.key])} />{c.label}</label>)}
          </div>
          <div><b>Obrigatórios (vermelho se faltar)</b>
            {CAMPOS_QUADRO.map(c => <label key={c.key}><input type="checkbox" checked={obrig.includes(c.key)} onChange={() => alternaObrig(c.key)} />{c.label}</label>)}
          </div>
        </div>
      )}

      <div className="pl-wrap">
        <table className="pl-tab">
          <thead><tr><th className="pl-thumb">Thumb</th>{COLS.filter(c => visiveis.includes(c.key)).map(c => <th key={c.key} style={{ minWidth: c.larg }}>{c.label}</th>)}<th>Status</th><th /></tr></thead>
          <tbody>
            {lista.map(r => {
              const cor = cores(r);
              return (
                <tr key={r.id}>
                  <td className={`pl-thumb qd-${cor.thumb}`}>{r.cover_url ? <img src={r.cover_url} alt="" loading="lazy" /> : <span>—</span>}</td>
                  {COLS.filter(c => visiveis.includes(c.key)).map(c => {
                    const cls = c.campo && c.tipo !== "bool" ? `qd-${cor[c.campo]}` : c.key === "thumb_reprovada" ? `qd-${cor.thumb}` : "";
                    const v = r[c.key];
                    return (
                      <td key={c.key} className={`pl-cel ${cls}`}>
                        {c.tipo === "multi" ? <Multi r={r} cats={cats} onChange={v => salvar(r, "categorias", v)} />
                          : c.tipo === "bool" ? <input type="checkbox" checked={Boolean(v)} onChange={e => salvar(r, c.key, e.target.checked)} aria-label={c.label} />
                          : c.tipo === "cat" ? <select value={String(v ?? "")} onChange={e => salvar(r, c.key, e.target.value)}>{CATS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}{v === "politica" && <option value="politica">Comunicação política</option>}</select>
                          : c.tipo === "longo" ? <textarea rows={2} defaultValue={String(v ?? "")} onBlur={e => salvar(r, c.key, e.target.value)} />
                          : <input defaultValue={String(v ?? "")} onBlur={e => salvar(r, c.key, e.target.value)} />}
                      </td>
                    );
                  })}
                  <td className="mute">{r.status}</td>
                  <td><Link href={`/admin/projetos/${r.id}`}>abrir</Link></td>
                </tr>
              );
            })}
            {lista.length === 0 && <tr><td colSpan={COLS.length + 3} className="mute">Nada com esse filtro.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Categorias do projeto: mostra as atuais (automáticas ou à mão) e deixa marcar/desmarcar. */
function Multi({ r, cats, onChange }: { r: Linha; cats: Cat[]; onChange: (v: string[] | null) => void }) {
  const manual = Array.isArray(r.categorias) && (r.categorias as string[]).length > 0;
  const atual = categoriasDe(r as unknown as Project, cats);
  const marcadas = [...atual.categoria, ...atual.setor];
  const alterna = (slug: string) => onChange(marcadas.includes(slug) ? marcadas.filter(s => s !== slug) : [...marcadas, slug]);
  return (
    <details className="pl-multi">
      <summary>{marcadas.length ? marcadas.map(s => nomeDe(cats, s)).join(", ") : "—"} <small className="mute">{manual ? "à mão" : "auto"}</small></summary>
      <div className="pl-multi-box">
        {(["categoria", "setor"] as const).map(t => (
          <div key={t}><b>{t === "categoria" ? "Categorias" : "Setor / área"}</b>
            {cats.filter(c => c.tipo === t).map(c => (
              <label key={c.slug}><input type="checkbox" checked={marcadas.includes(c.slug)} onChange={() => alterna(c.slug)} />{c.nome}</label>
            ))}
          </div>
        ))}
        {manual && <button type="button" className="btn ghost sm" onClick={() => onChange(null)}>Voltar ao automático</button>}
      </div>
    </details>
  );
}
