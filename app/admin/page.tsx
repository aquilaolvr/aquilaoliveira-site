import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import type { Project, ProjectStatus } from "@/lib/types";
import AdminBar from "@/components/admin/AdminBar";
import AutoRefresh from "@/components/admin/AutoRefresh";
import LinkField from "@/components/admin/LinkField";
import SubmitButton from "@/components/admin/SubmitButton";
import { createFromLink, createManual, publishProject } from "./actions";

export const dynamic = "force-dynamic";

const STATUSES: ProjectStatus[] = ["falhou", "processando", "rascunho", "publicado"];
const LABEL: Record<ProjectStatus, string> = { falhou: "Falharam", processando: "Processando", rascunho: "Rascunhos", publicado: "Publicados" };
const NO_FINAL = "Sem link do projeto final: preencha o link do vídeo completo na página do projeto para poder publicar.";
const hasFinal = (p: Project) => !!p.video_url?.trim();
const needsFinal = (p: Project) => p.status === "rascunho" && !hasFinal(p);

const PAGE = 60;

export default async function Admin({ searchParams }: { searchParams: Promise<{ erro?: string; n?: string; q?: string; st?: string }> }) {
  const { erro, n, q: qRaw, st } = await searchParams;
  const q = (qRaw ?? "").trim().slice(0, 80);
  const status = STATUSES.find(s => s === st);
  const limit = Math.min(Math.max(Number(n) || PAGE, PAGE), 1000);
  const { email } = await requireAdmin();
  let query = serviceClient().from("projects")
    .select("id, slug, number, title, client, year, video_url, status, error, source, cover_url, clip_mp4_url, frameio_file_name, suggested_title, link_info, updated_at");
  if (status) query = query.eq("status", status);
  if (q) {
    const t = q.replace(/[%_,()\\*]/g, " ").trim();
    if (t) query = query.or(`title.ilike.*${t}*,client.ilike.*${t}*,year.ilike.*${t}*`);
  }
  const { data, error } = await query.order("updated_at", { ascending: false }).limit(limit + 1);
  const hasMore = (data?.length ?? 0) > limit;
  const list = ((data ?? []) as Project[]).slice(0, limit);
  // Primeiro o que falta resolver: rascunhos sem link final; depois os grupos por status.
  const groups: [string, Project[], boolean?][] = [
    ["Rascunhos sem projeto final", list.filter(needsFinal), true],
    ...STATUSES.map(s => [LABEL[s], list.filter(p => p.status === s && !needsFinal(p))] as [string, Project[]]),
  ];
  const more = `/admin?n=${limit + PAGE}${q ? `&q=${encodeURIComponent(q)}` : ""}${status ? `&st=${status}` : ""}`;

  return (
    <main className="adm">
      <AdminBar email={email} />
      <div className="adm-top"><h1>Projetos</h1></div>

      <section className="adm-new">
        <form action={createFromLink}>
          <span className="cap">Novo projeto a partir de um vídeo</span>
          <div className="adm-new-row">
            <LinkField preview={false} />
            <SubmitButton className="btn primary" pendingText="Criando…">Criar e gerar thumb</SubmitButton>
          </div>
          <small className="mute">O sistema baixa o vídeo, gera a thumb animada e cria um rascunho. Vídeos do Frame.io entram sozinhos.</small>
          {erro === "link" && <p className="adm-err">Link inválido — use um endereço completo começando com https://</p>}
        </form>
        <form action={createManual}><button className="btn ghost sm">ou criar projeto vazio</button></form>
      </section>
      <form className="adm-filter" method="get" action="/admin">
        <input type="search" name="q" defaultValue={q} placeholder="Buscar por título, cliente ou ano" aria-label="Buscar projetos" />
        <select name="st" defaultValue={status ?? ""} aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          {STATUSES.map(s => <option key={s} value={s}>{LABEL[s]}</option>)}
        </select>
        <button className="btn sm">Filtrar</button>
        {(q || status) && <Link className="btn ghost sm" href="/admin">Limpar</Link>}
      </form>
      {list.some(p => p.status === "processando") && <AutoRefresh />}
      {error && <p className="adm-err">Erro ao ler o banco: {error.message}</p>}
      {!error && !list.length && <p className="mute">{q || status ? "Nenhum projeto encontrado com esses filtros." : "Nenhum projeto ainda."}</p>}
      {groups.map(([label, items, warn]) => {
        if (!items.length) return null;
        return (
          <section key={label} className="adm-group">
            <h2>{label} <sup>{items.length}</sup></h2>
            <div className="adm-list">
              {items.map(p => (
                <div key={p.id} className="adm-row">
                  <Link href={`/admin/projetos/${p.id}`} className={`adm-item st-${p.status}`}>
                    <span className="adm-thumb" style={{ backgroundImage: p.cover_url ? `url(${p.cover_url})` : undefined }} />
                    <span className="adm-info">
                      <b>{p.title || p.suggested_title || p.frameio_file_name || (p.status === "processando" ? "Baixando o vídeo…" : "Sem título")}</b>
                      <small>{[p.client, p.year, new Date(p.updated_at!).toLocaleDateString("pt-BR")].filter(Boolean).join(" · ")}</small>
                      {p.status === "falhou" && <small className="adm-err">{p.error}</small>}
                    </span>
                    <span className="adm-tags">
                      {warn && <span className="badge b-semfinal">SEM PROJETO FINAL</span>}
                      <span className={`badge b-${p.status}`}>{p.status}</span>
                    </span>
                  </Link>
                  {p.status === "rascunho" && (
                    <form action={publishProject}>
                      <input type="hidden" name="id" value={p.id} />
                      <span title={hasFinal(p) ? "Publicar no site" : NO_FINAL}>
                        <SubmitButton className="btn primary sm" disabled={!hasFinal(p)} pendingText="Publicando…">Publicar</SubmitButton>
                      </span>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}
      {hasMore && <p><Link className="btn ghost" href={more}>Carregar mais projetos</Link></p>}
    </main>
  );
}
