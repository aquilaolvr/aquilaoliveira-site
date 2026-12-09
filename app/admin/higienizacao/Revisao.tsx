"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { aplicarHigiene, limparMarcasSoltas } from "./actions";

export type Linha = {
  id: string; status: string; tituloAtual: string; clienteAtual: string; original: string;
  title: string; client: string;
};

export default function Revisao({ linhas, soltas }: { linhas: Linha[]; soltas: { id: string; nome: string }[] }) {
  const router = useRouter();
  const [edit, setEdit] = useState(() => new Map(linhas.map(l => [l.id, { title: l.title, client: l.client, on: true }])));
  const [filtro, setFiltro] = useState("");
  const [msg, setMsg] = useState("");
  const [pend, start] = useTransition();

  const clientes = useMemo(() => {
    const c = new Map<string, number>();
    for (const l of linhas) c.set(l.client || "(sem cliente)", (c.get(l.client || "(sem cliente)") ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [linhas]);
  const visiveis = linhas.filter(l => !filtro || (l.client || "(sem cliente)") === filtro);
  const marcadas = linhas.filter(l => edit.get(l.id)?.on);

  const muda = (id: string, k: "title" | "client" | "on", v: string | boolean) =>
    setEdit(m => { const n = new Map(m); n.set(id, { ...n.get(id)!, [k]: v }); return n; });
  const marcarTodos = (on: boolean) =>
    setEdit(m => { const n = new Map(m); for (const l of visiveis) n.set(l.id, { ...n.get(l.id)!, on }); return n; });

  const aplicar = () => start(async () => {
    const trocas = marcadas.map(l => ({ id: l.id, title: edit.get(l.id)!.title, client: edit.get(l.id)!.client }));
    const r = await aplicarHigiene(trocas);
    setMsg(`${r.ok} projetos atualizados.${r.erros.length ? ` Problemas: ${r.erros.slice(0, 5).join(" · ")}` : ""}`);
    router.refresh();
  });
  const limpar = () => start(async () => {
    const r = await limparMarcasSoltas(soltas.map(s => s.id));
    setMsg(`${r.ok} marcas soltas apagadas.`);
    router.refresh();
  });

  if (!linhas.length) return (
    <>
      <p className="hg-ok">Tudo limpo: nenhum título com código do Notion e nenhum cliente com grafia repetida.</p>
      {soltas.length > 0 && <Soltas soltas={soltas} limpar={limpar} pend={pend} />}
      {msg && <p className="mute">{msg}</p>}
    </>
  );

  return (
    <>
      <div className="hg-barra">
        <select value={filtro} onChange={e => setFiltro(e.target.value)} aria-label="Filtrar por cliente">
          <option value="">Todos os clientes ({linhas.length})</option>
          {clientes.map(([c, n]) => <option key={c} value={c}>{c} ({n})</option>)}
        </select>
        <button type="button" className="btn ghost sm" onClick={() => marcarTodos(true)}>Marcar todos</button>
        <button type="button" className="btn ghost sm" onClick={() => marcarTodos(false)}>Desmarcar todos</button>
        <span className="hg-sp" />
        <button type="button" className="btn primary" disabled={pend || !marcadas.length} onClick={aplicar}>
          {pend ? "Aplicando…" : `Aplicar ${marcadas.length} marcados`}
        </button>
      </div>
      {msg && <p className="hg-ok">{msg}</p>}
      <div className="hg-lista">
        {visiveis.map(l => {
          const e = edit.get(l.id)!;
          return (
            <div key={l.id} className={`hg-item${e.on ? "" : " off"}`}>
              <input type="checkbox" checked={e.on} onChange={x => muda(l.id, "on", x.target.checked)} aria-label="Aplicar esta linha" />
              <div className="hg-campos">
                <p className="hg-antes">
                  {l.original && l.original !== l.tituloAtual ? <>{l.original} · </> : null}
                  <b>{l.tituloAtual || "(sem título)"}</b>{l.clienteAtual ? <> · {l.clienteAtual}</> : null}
                  {l.status === "publicado" && <span className="hg-pub">publicado</span>}
                </p>
                <div className="hg-depois">
                  <input value={e.title} onChange={x => muda(l.id, "title", x.target.value)} aria-label="Título novo" />
                  <input value={e.client} onChange={x => muda(l.id, "client", x.target.value)} placeholder="Cliente" aria-label="Cliente novo" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {soltas.length > 0 && <Soltas soltas={soltas} limpar={limpar} pend={pend} />}
    </>
  );
}

function Soltas({ soltas, limpar, pend }: { soltas: { id: string; nome: string }[]; limpar: () => void; pend: boolean }) {
  return (
    <section className="hg-soltas">
      <h2>Marcas sem nenhum projeto ({soltas.length})</h2>
      <p className="mute">Sobraram depois de juntar os nomes. Não têm logo e não aparecem no site. Rode depois de aplicar.</p>
      <p>{soltas.map(s => s.nome).join(" · ")}</p>
      <button type="button" className="btn sm" disabled={pend} onClick={limpar}>Apagar essas marcas</button>
    </section>
  );
}
