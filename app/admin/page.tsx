import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { serviceKeyProblem } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";
import { CATS } from "@/lib/content";
import { detect } from "@/lib/plataforma";
import type { Project, ProjectStatus } from "@/lib/types";
import AdminBar from "@/components/admin/AdminBar";
import AutoRefresh from "@/components/admin/AutoRefresh";
import LinkField from "@/components/admin/LinkField";
import SubmitButton from "@/components/admin/SubmitButton";
import { createFromLink, createManual } from "./actions";

export const dynamic = "force-dynamic";

const ORDER: [ProjectStatus, string][] = [["falhou", "Falharam"], ["processando", "Processando"], ["rascunho", "Rascunhos"], ["publicado", "Publicados"]];

const PAGE = 60;

const STATUS_LABEL: Record<ProjectStatus, string> = { falhou: "Falharam", processando: "Processando", rascunho: "Rascunhos", publicado: "Publicados" };

export default async function Admin({ searchParams }: { searchParams: Promise<{ erro?: string; n?: string; q?: string; status?: string }> }) {
  const { erro, n, q: qRaw, status } = await searchParams;
  const limit = Math.min(Math.max(Number(n) || PAGE, PAGE), 1000);
  const { email, isOwner } = await requireAdmin();
  // texto da busca: tira os caracteres que têm função no filtro do PostgREST
  const q = String(qRaw ?? "").replace(/[,()%*_\\":.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  const st = ORDER.some(([k]) => k === status) ? (status as ProjectStatus) : null;
  let query = serviceClient().from("projects")
    .select("id, slug, number, title, client, year, category, role, video_url, thumb_source_url, status, error, source, cover_url, clip_mp4_url, frameio_file_name, suggested_title, link_info, updated_at")
    .order("updated_at", { ascending: false }).limit(1000);
  if (st) query = query.eq("status", st);
  if (q) query = query.or(`title.ilike.%${q}%,client.ilike.%${q}%,year.ilike.%${q}%`);
  const { data, error } = await query;
  // quem falta resolver vem primeiro: sem link do projeto final, depois o mais recente
  const semFinal = (p: Project) => !p.video_url;
  const all = ((data ?? []) as Project[]).sort((a, b) => Number(semFinal(b)) - Number(semFinal(a)));
  const hasMore = all.length > limit;
  const list = all.slice(0, limit);
  const filtrando = Boolean(q || st);

  return (
    <main className="adm">
      <AdminBar email={email} isOwner={isOwner} />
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
      <form method="get" action="/admin" className="adm-search">
        <input type="search" name="q" defaultValue={q} placeholder="Buscar por título, cliente ou ano" aria-label="Buscar projetos" />
        <select name="status" defaultValue={st ?? ""} aria-label="Filtrar por status">
          <option value="">Todos os status</option>
          {ORDER.map(([k]) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
        </select>
        <button className="btn primary">Buscar</button>
        {filtrando && <Link className="btn ghost" href="/admin">Limpar</Link>}
      </form>
      {filtrando && <p className="mute">{all.length} {all.length === 1 ? "projeto encontrado" : "projetos encontrados"}.</p>}
      {list.some(p => p.status === "processando") && <AutoRefresh />}
      {error && (
        <p className="adm-err">
          Erro ao ler o banco: {error.message}.{" "}
          {serviceKeyProblem()
            ? <>A variável SUPABASE_SERVICE_ROLE_KEY do worker (Cloudflare) parece ser a chave pública (“{serviceKeyProblem()}”). Troque pela chave <b>service_role / secret</b> (Supabase → Project Settings → API Keys) e faça o Trigger deploy.</>
            : error.code === "42501" ? <>Sem permissão de leitura: rode no Supabase o SQL <code>grant all on all tables in schema public to service_role;</code></> : null}
        </p>
      )}
      {ORDER.map(([stKey, label]) => {
        const items = list.filter(p => p.status === stKey);
        if (!items.length) return null;
        return (
          <section key={stKey} className="adm-group">
            <h2>{label} <sup>{items.length}</sup></h2>
            <div className="adm-list">
              {items.map(p => (
                <Link key={p.id} href={`/admin/projetos/${p.id}`} className={`adm-item st-${p.status}`}>
                  <span className="adm-thumb" style={{ backgroundImage: p.cover_url ? `url(${p.cover_url})` : undefined }} />
                  <span className="adm-info">
                    <b>{p.title || p.suggested_title || p.frameio_file_name || (p.status === "processando" ? "Baixando o vídeo…" : "Sem título")}</b>
                    <small>{[p.client, p.year, p.category ? CATS[p.category] : null, p.role, p.number, p.source === "frameio" ? "Frame.io" : p.source === "link" ? `Link${p.link_info?.plataforma ? ` · ${p.link_info.plataforma}` : ""}` : null].filter(Boolean).join(" · ") || "Sem dados ainda"}</small>
                    {p.status === "falhou" && <small className="adm-err">{p.error}</small>}
                  </span>
                  <span className="adm-tags">
                    {/* a etiqueta vermelha é só para o que falta resolver: quem já está publicado não leva */}
                    {semFinal(p) && p.status !== "processando" && p.status !== "publicado" && <span className="badge b-semfinal" title="Falta o link do projeto final: sem ele não dá para publicar.">SEM PROJETO FINAL</span>}
                    {p.video_url && <span className="badge b-fonte" title={p.video_url}>{detect(p.video_url)?.name ?? "Link"}</span>}
                    <span className={`badge b-${p.status}`}>{p.status}</span>
                    <span className="btn ghost sm adm-edit">Editar</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      {!list.length && !error && <p className="mute">{filtrando ? "Nada encontrado para essa busca." : "Nenhum projeto ainda."}</p>}
      {hasMore && <p><Link className="btn ghost" href={`/admin?n=${limit + PAGE}${q ? `&q=${encodeURIComponent(q)}` : ""}${st ? `&status=${st}` : ""}`}>Carregar mais projetos</Link></p>}
    </main>
  );
}
