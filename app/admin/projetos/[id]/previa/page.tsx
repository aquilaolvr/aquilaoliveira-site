import Link from "next/link";
import { notFound } from "next/navigation";
import ProjetoView from "@/components/v2/ProjetoView";
import Shell from "@/components/v2/Shell";
import { requireAdmin } from "@/lib/admin";
import { getPublished } from "@/lib/projects";
import { serviceClient } from "@/lib/supabase/server";
import type { Project } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pré-visualização", robots: { index: false, follow: false } };

/** Mostra o projeto (mesmo rascunho) com a página pública de verdade — só para quem está logado no painel. */
export default async function Previa({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { data } = await serviceClient().from("projects").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const p = { ...(data as Project), stills: (data as Project).stills ?? [], results: (data as Project).results ?? {}, title: (data as Project).title || (data as Project).suggested_title || "Sem título" };
  const all = await getPublished();
  const next = all.find(x => x.slug !== p.slug) ?? p;
  return (
    <Shell>
      <div className="previa-bar">
        <span>Pré-visualização · {data.status === "publicado" ? "já publicado" : "rascunho, ainda não está no site"} · mostra o que está salvo</span>
        <Link href={`/admin/projetos/${id}`}>← Voltar à edição</Link>
      </div>
      <ProjetoView p={p} next={next} all={all} preview />
    </Shell>
  );
}
