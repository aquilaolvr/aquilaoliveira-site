import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import type { Project, ProjectStatus } from "@/lib/types";
import AdminBar from "@/components/admin/AdminBar";
import AutoRefresh from "@/components/admin/AutoRefresh";
import LinkField from "@/components/admin/LinkField";
import SubmitButton from "@/components/admin/SubmitButton";
import { createFromLink, createManual } from "./actions";

export const dynamic = "force-dynamic";

const ORDER: [ProjectStatus, string][] = [["falhou", "Falharam"], ["processando", "Processando"], ["rascunho", "Rascunhos"], ["publicado", "Publicados"]];

const PAGE = 60;

export default async function Admin({ searchParams }: { searchParams: Promise<{ erro?: string; n?: string }> }) {
  const { erro, n } = await searchParams;
  const limit = Math.min(Math.max(Number(n) || PAGE, PAGE), 1000);
  const { email, isOwner } = await requireAdmin();
  const { data, error } = await serviceClient().from("projects")
    .select("id, slug, number, title, status, error, source, cover_url, clip_mp4_url, frameio_file_name, suggested_title, link_info, updated_at")
    .order("updated_at", { ascending: false }).limit(limit + 1);
  const hasMore = (data?.length ?? 0) > limit;
  const list = ((data ?? []) as Project[]).slice(0, limit);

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
      {list.some(p => p.status === "processando") && <AutoRefresh />}
      {error && <p className="adm-err">Erro ao ler o banco: {error.message}</p>}
      {ORDER.map(([st, label]) => {
        const items = list.filter(p => p.status === st);
        if (!items.length) return null;
        return (
          <section key={st} className="adm-group">
            <h2>{label} <sup>{items.length}</sup></h2>
            <div className="adm-list">
              {items.map(p => (
                <Link key={p.id} href={`/admin/projetos/${p.id}`} className={`adm-item st-${p.status}`}>
                  <span className="adm-thumb" style={{ backgroundImage: p.cover_url ? `url(${p.cover_url})` : undefined }} />
                  <span className="adm-info">
                    <b>{p.title || p.suggested_title || p.frameio_file_name || (p.status === "processando" ? "Baixando o vídeo…" : "Sem título")}</b>
                    <small>{[p.number, p.source === "frameio" ? "Frame.io" : p.source === "link" ? `Link${p.link_info?.plataforma ? ` · ${p.link_info.plataforma}` : ""}` : null, new Date(p.updated_at!).toLocaleString("pt-BR")].filter(Boolean).join(" · ")}</small>
                    {p.status === "falhou" && <small className="adm-err">{p.error}</small>}
                  </span>
                  <span className={`badge b-${p.status}`}>{p.status}</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      {hasMore && <p><Link className="btn ghost" href={`/admin?n=${limit + PAGE}`}>Carregar mais projetos</Link></p>}
    </main>
  );
}
