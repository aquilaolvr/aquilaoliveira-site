import Link from "next/link";
import AdminBar from "@/components/admin/AdminBar";
import { requireAdmin } from "@/lib/admin";
import { getQuadroConfig } from "@/lib/quadro-config";
import { camposDe, resumo } from "@/lib/quadro";
import { serviceClient } from "@/lib/supabase/server";
import QuadroTabela, { type Com, type LinhaQ } from "./QuadroTabela";
import { selecionar } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quadro de status" };

export default async function Quadro({ searchParams }: { searchParams: Promise<{ ver?: string; q?: string }> }) {
  const { email, isOwner } = await requireAdmin();
  const cfg = await getQuadroConfig();
  const { ver, q } = await searchParams;
  const { data, error } = await serviceClient().from("projects").select("*").order("updated_at", { ascending: false }).limit(2000);
  const todos = (data ?? []) as LinhaQ[];
  const faltaMigration = todos.length > 0 && !("quadro_status" in todos[0]);
  const noQuadro = todos.filter(p => p.selecionado);
  const banco = todos.filter(p => !p.selecionado && (!q || `${p.title} ${p.client}`.toLowerCase().includes(q.toLowerCase())));
  const abaBanco = ver === "banco";

  // conversa de cada projeto do quadro (sem a tabela ainda: lista vazia)
  const coms: Record<string, Com[]> = {};
  if (noQuadro.length && !abaBanco) {
    const { data: cs } = await serviceClient().from("projeto_comentarios").select("id, project_id, autor, texto, criado_em")
      .in("project_id", noQuadro.map(p => p.id)).order("criado_em", { ascending: true }).limit(2000);
    for (const c of (cs ?? []) as Com[]) (coms[c.project_id] ??= []).push(c);
  }

  return (
    <main className="adm adm-wide">
      <AdminBar email={email} isOwner={isOwner} />
      <div className="adm-top">
        <h1>Quadro de status</h1>
        <nav className="qd-abas">
          <Link href="/admin/quadro" className={!abaBanco ? "on" : ""}>Selecionados <b>{noQuadro.length}</b></Link>
          <Link href="/admin/quadro?ver=banco" className={abaBanco ? "on" : ""}>Banco <b>{todos.length - noQuadro.length}</b></Link>
        </nav>
      </div>
      <p className="mute">
        Cada linha é um projeto selecionado. Em cada coluna, o valor começa automático (pelos dados do projeto) e você troca à mão quando precisar:
        OK, Parcial, Falta, N/A ou Em aberto. “O que falta” é o recado para o time. O banco guarda tudo; só o que você seleciona entra aqui.
      </p>
      {error && <p className="adm-err">Erro ao ler o banco: {error.message}</p>}
      {faltaMigration && <p className="adm-err">Rode a migration 0026 no Supabase para salvar os valores à mão, a ordem e as colunas extras.</p>}

      {!abaBanco ? (
        noQuadro.length === 0
          ? <p className="mute">Nenhum projeto selecionado. Abra o <Link href="/admin/quadro?ver=banco">Banco</Link> e escolha o que vai ao ar.</p>
          : <QuadroTabela linhas={noQuadro} obrigatorios={cfg.obrigatorios} extras={cfg.extras} coms={coms} />
      ) : (
        <>
          <form className="qd-busca"><input type="hidden" name="ver" value="banco" /><input name="q" defaultValue={q} placeholder="Buscar no banco por título ou cliente" /><button className="btn sm">Buscar</button></form>
          <ul className="qd-banco">
            {banco.map(p => {
              const r = resumo(camposDe(p as never, cfg.obrigatorios));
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
