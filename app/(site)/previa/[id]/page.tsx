import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProjectBody from "@/components/v2/ProjectBody";
import { getCategoriasAdmin } from "@/lib/categorias";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import type { Project } from "@/lib/types";
import { withMedia } from "@/lib/media";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Prévia", robots: { index: false, follow: false } };

/** Prévia do projeto (rascunho ou publicado) exatamente como a página pública. Só para operadores. */
export default async function Previa({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await serviceClient().from("projects").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const p = data as Project;
  return (
    <main className="v2-page">
      <div className="previa-bar">
        <span>Prévia — {p.status === "publicado" ? "já publicado" : "rascunho, só você vê"}</span>
        <Link href={`/admin/projetos/${id}`}>← Voltar à edição</Link>
      </div>
      <ProjectBody p={withMedia({ ...p, stills: p.stills ?? [], results: p.results ?? {} })} cats={(await getCategoriasAdmin()).cats} />
    </main>
  );
}
