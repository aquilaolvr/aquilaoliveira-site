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

const ORDER: [ProjectStatus, string][] = [["falhou", "Falharam"], ["processando", "Processando"], ["rascunho", "Rascunhos"], ["publicado", "Publicados"]];

const PAGE = 60;

const STATUSES = ORDER.map(([s]) => s);
const NO_FINAL = "Sem link do projeto final: cole o link do vídeo final na página do projeto para poder publicar.";

export default async function Admin({ searchParams }: { searchParams: Promise<{ erro?: string; n?: string; q?: string; status?: string }> }) {
  const { erro, n, q: qRaw, status: stRaw } = await searchParams;
  const q = (qRaw ?? "").trim().slice(0, 80);
  const status = STATUSES.find(s => s === stRaw);
  // Tira o que quebra a sintaxe do filtro .or() do PostgREST e os curingas do LIKE.
  const term = q.replace(/[,()%_*\\]/g, " ").trim();
  const limit = Math.min(Math.max(Number(n) || PAGE, PAGE), 1000);
  const { email } = await requireAdmin();
  let query = serviceClient().from("projects")
    .select("id, slug, number, title, client, year, category, video_url, status, error, source, cover_url, frameio_file_name, suggested_title, link_info, updated_at");
  if (status) query = query.eq("status", status);
  if (term) query = query.or(`title.ilike.%${term}%,client.ilike.%${term}%,year.ilike.%${term}%,suggested_title.ilike.%${term}%`);
  const { data, error } = await query.order("updated_at", { ascending: false }).limit(limit + 1);
  const hasMore = (data?.length ?? 0) > limit;
  const list = ((data ?? []) as Project[]).slice(0, limit);
  const filterQs = `${q ? `&q=${encodeURIComponent(q)}` : ""}${status ? `&status=${status}` : ""}`;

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
      {list.some(p => p.status === "processando") && <AutoRefresh />}
      {error && <p className="adm-err">Erro ao ler o banco: {error.message}</p>}
      <form className="adm-filter" method="get" action="/admin" role="search">
        <input type="search" name="q" defaultValue={q} placeholder="Buscar por título, cliente ou ano" aria-label="Buscar projetos" />
        <select name="status" defaultValue={status ?? ""} aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          {ORDER.map(([st, label]) => <option key={st} value={st}>{label}</option>)}
        </select>
        <button className="btn sm">Filtrar</button>
        {(q || status) && <Link className="btn ghost sm" href="/admin">Limpar</Link>}
      </form>
      {!list.length && !error && <p className="mute">{q || status ? "Nenhum projeto encontrado com esse filtro." : "Nenhum projeto ainda."}</p>}
      {ORDER.map(([st, label]) => {
        // Rascunhos sem link final primeiro (o que falta resolver); depois, os mais recentes.
        const items = list.filter(p => p.status === st).sort((a, b) =>
          st === "rascunho" ? Number(!!a.video_url) - Number(!!b.video_url) : 0);
        if (!items.length) return null;
        return (
          <section key={st} className="adm-group">
            <h2>{label} <sup>{items.length}</sup></h2>
            <div className="adm-list">
              {items.map(p => {
                const noFinal = !p.video_url;
                const canPublish = !noFinal && !!p.title && !!p.category;
                const why = noFinal ? NO_FINAL : !p.title || !p.category ? "Preencha título e frente na página do projeto antes de publicar." : "";
                return (
                  <div key={p.id} className={`adm-item st-${p.status}`}>
                    <Link href={`/admin/projetos/${p.id}`} className="adm-link">
                      <span className="adm-thumb" style={{ backgroundImage: p.cover_url ? `url(${p.cover_url})` : undefined }} />
                      <span className="adm-info">
                        <b>{p.title || p.suggested_title || p.frameio_file_name || (p.status === "processando" ? "Baixando o vídeo…" : "Sem título")}</b>
                        <small>{[p.client, p.year, new Date(p.updated_at!).toLocaleDateString("pt-BR")].filter(Boolean).join(" · ")}</small>
                        {p.status === "falhou" && <small className="adm-err">{p.error}</small>}
                      </span>
                    </Link>
                    <span className="adm-side">
                      {noFinal && p.status !== "processando" && p.status !== "falhou" && <span className="badge b-semfinal" title={NO_FINAL}>Sem projeto final</span>}
                      <span className={`badge b-${p.status}`}>{p.status}</span>
                      {p.status === "rascunho" && (
                        <form action={publishProject} title={why || undefined}>
                          <input type="hidden" name="id" value={p.id} />
                          <SubmitButton className="btn primary sm" disabled={!canPublish} pendingText="Publicando…">Publicar</SubmitButton>
                        </form>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      {hasMore && <p><Link className="btn ghost" href={`/admin?n=${limit + PAGE}${filterQs}`}>Carregar mais projetos</Link></p>}
    </main>
  );
}
