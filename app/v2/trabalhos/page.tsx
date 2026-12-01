import Gallery from "@/components/v2/Gallery";
import { getPublished } from "@/lib/projects";
import { MAIN_FILTERS, MORE_FILTERS, TAGS, tagsOf } from "@/lib/tags";

export const revalidate = 60;
export const metadata = { title: "Trabalhos — versão 2" };

export default async function TrabalhosV2() {
  const projects = await getPublished();
  const items = projects.map(p => ({ p, tags: tagsOf(p) }));
  const used = new Set(items.flatMap(i => i.tags));
  const tags = TAGS.filter(t => used.has(t.key)).map(({ key, label }) => ({ key, label }));

  return (
    <main className="v2-page">
      <section className="v2-works-head">
        <h1 className="v2-giant">Trabalhos</h1>
        <p className="v2-mono v2-dim">Acervo 2014 — 2026 · {projects.length} obras · Salvador, BA</p>
      </section>
      <Gallery items={items} main={MAIN_FILTERS} more={MORE_FILTERS} tags={tags} />
    </main>
  );
}
