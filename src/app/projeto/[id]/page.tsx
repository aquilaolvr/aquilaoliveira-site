import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProjectView } from "@/components/site/project-view";
import { SiteFooter } from "@/components/site/site-footer";
import { getProject, P } from "@/data/projetos";

// Uma página HTML por projeto, gerada no build.
export const dynamicParams = false;
export function generateStaticParams() {
  return P.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/projeto/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = getProject(id);
  if (!p) return {};
  return {
    title: p.t,
    description: `${p.client} · ${p.role.pt}`,
    openGraph: { title: p.t, images: [{ url: `/images/${p.img}.jpg` }] },
  };
}

export default async function Projeto({ params }: PageProps<"/projeto/[id]">) {
  const { id } = await params;
  if (!getProject(id)) notFound();
  return (
    <main>
      <ProjectView id={id} />
      <SiteFooter />
    </main>
  );
}
