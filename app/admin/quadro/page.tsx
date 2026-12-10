import Link from "next/link";
import AdminBar from "@/components/admin/AdminBar";
import { requireAdmin } from "@/lib/admin";
import { getObrigatorios } from "@/lib/quadro-config";
import { camposDe, resumo } from "@/lib/quadro";
import { serviceClient } from "@/lib/supabase/server";
import { apagarComentario, comentar, reprovarThumb, salvarObservacao, selecionar } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quadro de status" };

type Row = Record<string, unknown> & { id: string; title: string | null; client: string | null; year: string | null; cover_url: string | null;
  status: string; selecionado?: boolean; thumb_reprovada?: boolean; stills?: string[] };

export default async function Quadro({ searchParams }: { searchParams: Promise<{ ver?: string; q?: string }> }) {
  const { email, isOwner } = await requireAdmin();
  const obrig = await getObrigatorios();
  const { ver, q } = await searchParams;
  const { data, error } = await serviceClient().from("projects").select("*").order("updated_at", { ascending: false }).limit(2000);
  const todos = ((data ?? []) as Row[]);
  const faltaMigration = todos.length > 0 && !("selecionado" in todos[0]);
  const noQuadro = todos.filter(p => p.selecionado);
  const banco = todos.filter(p => !p.selecionado && (!q || `${p.title} ${p.client}`.toLowerCase().includes(q.toLowerCase())));
  const abaBanco = ver === "banco";

  // conversa de cada projeto do quadro (sem a tabela ainda: lista vazia)
  type Com = { id: number; project_id: string; autor: string; texto: string; criado_em: string };
  const coms = new Map<string, Com[]>();
  if (noQuadro.length) {
    const { data: cs } = await serviceClient().from("projeto_comentarios").select("id, project_id, autor, texto, criado_em")
      .in("project_id", noQuadro.map(p => p.id)).order("criado_em", { ascending: false }).limit(1000);
    for (const c of (cs ?? []) as Com[]) coms.set(c.project_id, [...(coms.get(c.project_id) ?? []), c]);
  }
  const quando = (d: string) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Bahia", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  const cards = noQuadro.map(p => ({ p, campos: camposDe(p as never, obrig) })).map(x => ({ ...x, r: resumo(x.campos) }))
    .sort((a, b) => Number(a.r.pronto) - Number(b.r.pronto) || b.r.faltam - a.r.faltam);
  const prontos = cards.filter(c => c.r.pronto).length;

  return (
    <main className="adm">
      <AdminBar email={email} isOwner={isOwner} />
      <div className="adm-top">
        <h1>Quadro de status</h1>
        <nav className="qd-abas">
          <Link href="/admin/quadro" className={!abaBanco ? "on" : ""}>Selecionados <b>{noQuadro.length}</b></Link>
          <Link href="/admin/quadro?ver=banco" className={abaBanco ? "on" : ""}>Banco <b>{todos.length - noQuadro.length}</b></Link>
        </nav>
      </div>
      <p className="mute">
        O banco guarda tudo; só o que você seleciona entra no quadro e vira prioridade da equipe. Verde = feito · cinza = em aberto · vermelho = obrigatório que falta.
      </p>
      {error && <p className="adm-err">Erro ao ler o banco: {error.message}</p>}
      {faltaMigration && <p className="adm-err">Rode a migration 0022 no Supabase para ativar a seleção e a reprovação de thumb.</p>}

      {!abaBanco ? (
        <>
          <p className="qd-sum"><b>{prontos}</b> de {cards.length} prontos para publicar</p>
          {cards.length === 0 && <p className="mute">Nenhum projeto selecionado. Abra o <Link href="/admin/quadro?ver=banco">Banco</Link> e escolha o que vai ao ar.</p>}
          <div className="qd-grid">
            {cards.map(({ p, campos, r }) => (
              <article key={p.id} className={`qd-card${r.pronto ? " is-pronto" : ""}`}>
                <div className="qd-thumb">
                  {p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" /> : <span>sem thumb</span>}
                  <span className={`qd-tag ${p.status}`}>{p.status}</span>
                </div>
                <div className="qd-body">
                  <h3><Link href={`/admin/projetos/${p.id}`}>{p.title || "(sem título)"}</Link></h3>
                  <small className="mute">{[p.client, p.year].filter(Boolean).join(" · ") || "—"}</small>
                  <div className="qd-bar"><span style={{ width: `${(r.feitos / r.total) * 100}%` }} /></div>
                  <small className="mute">{r.feitos}/{r.total} obrigatórios{r.faltam ? ` · ${r.faltam} faltando` : ""}</small>
                  <ul className="qd-campos">
                    {campos.map(c => <li key={c.key} className={`qd-${c.cor}`} title={c.dica ?? (c.obrigatorio ? "Obrigatório" : "Opcional")}>{c.label}</li>)}
                  </ul>
                  <form action={salvarObservacao.bind(null, p.id)} className="qd-obs">
                    <label>Observação<textarea name="observacao" rows={2} maxLength={1000} defaultValue={String(p.observacao ?? "")} placeholder="O que falta, combinados, avisos para o time…" /></label>
                    <button className="btn ghost sm">Salvar observação</button>
                  </form>
                  <details className="qd-conversa">
                    <summary>Comentários <b>{coms.get(p.id)?.length ?? 0}</b></summary>
                    <ul>
                      {(coms.get(p.id) ?? []).map(c => (
                        <li key={c.id}>
                          <small className="mute">{c.autor.split("@")[0]} · {quando(c.criado_em)}</small>
                          <p>{c.texto}</p>
                          <form action={apagarComentario.bind(null, c.id)}><button className="qd-x" aria-label="Apagar comentário">apagar</button></form>
                        </li>
                      ))}
                    </ul>
                    <form action={comentar.bind(null, p.id)} className="qd-novo">
                      <textarea name="texto" rows={2} maxLength={1000} required placeholder="Escreva um comentário para o time…" />
                      <button className="btn sm">Comentar</button>
                    </form>
                  </details>
                  <div className="qd-acoes">
                    {p.cover_url && (
                      <form action={reprovarThumb.bind(null, p.id, !p.thumb_reprovada)}>
                        <button className="btn ghost sm">{p.thumb_reprovada ? "Aprovar thumb" : "Reprovar thumb"}</button>
                      </form>
                    )}
                    <Link className="btn ghost sm" href={`/admin/projetos/${p.id}`}>Completar</Link>
                    <form action={selecionar.bind(null, p.id, false)}><button className="btn ghost sm">Tirar do quadro</button></form>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <>
          <form className="qd-busca"><input type="hidden" name="ver" value="banco" /><input name="q" defaultValue={q} placeholder="Buscar no banco por título ou cliente" /><button className="btn sm">Buscar</button></form>
          <ul className="qd-banco">
            {banco.map(p => {
              const r = resumo(camposDe(p as never, obrig));
              return (
                <li key={p.id}>
                  {p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" /> : <span className="db-semcapa" />}
                  <span className="qd-b-tit"><Link href={`/admin/projetos/${p.id}`}>{p.title || "(sem título)"}</Link><small className="mute">{[p.client, p.year].filter(Boolean).join(" · ") || "—"}</small></span>
                  <span className="mute">{r.feitos}/{r.total}</span>
                  <form action={selecionar.bind(null, p.id, true)}><button className="btn sm">Selecionar</button></form>
                </li>
              );
            })}
            {banco.length === 0 && <li className="mute">Nada no banco{q ? " com essa busca" : ""}.</li>}
          </ul>
        </>
      )}
    </main>
  );
}
