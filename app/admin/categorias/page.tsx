import AdminBar from "@/components/admin/AdminBar";
import { requireAdmin } from "@/lib/admin";
import { getCategoriasAdmin } from "@/lib/categorias";
import { serviceClient } from "@/lib/supabase/server";
import { categoriasDe } from "@/lib/tags";
import type { Project } from "@/lib/types";
import { apagarCategoria, criarCategoria, salvarCategoria } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Categorias" };

export default async function Categorias() {
  const { email, isOwner } = await requireAdmin();
  const { cats, tabela } = await getCategoriasAdmin();
  const { data } = await serviceClient().from("projects").select("*").eq("status", "publicado").limit(2000);
  const conta = new Map<string, number>();
  for (const p of (data ?? []) as Project[]) {
    const c = categoriasDe(p, cats);
    for (const s of [...c.categoria, ...c.setor]) conta.set(s, (conta.get(s) ?? 0) + 1);
  }
  const grupos = [["categoria", "Categorias (tipo de trabalho)"], ["setor", "Setor / área"]] as const;

  return (
    <main className="adm">
      <AdminBar email={email} isOwner={isOwner} />
      <h1>Categorias</h1>
      <p className="mute">
        São os filtros da página de projetos. Ordem menor aparece primeiro (as 6 primeiras categorias ficam à vista; o resto em “+ Mais categorias”).
        Palavras-chave, separadas por vírgula: o projeto entra sozinho quando a função, o cliente, o título ou a descrição tem uma delas
        (sem diferença de acento; “document” pega “documentário”). Use <code>grupo-clipe</code>, <code>grupo-cobertura</code>, <code>frente-politica</code> etc. para casar com o Grupo e a Categoria do projeto.
        Para escolher na mão, use a coluna Categorias da Planilha.
      </p>
      {!tabela && <p className="adm-err">Rode a migration 0025 no Supabase para poder editar. Até lá vale a lista padrão abaixo.</p>}

      {grupos.map(([tipo, titulo]) => (
        <section key={tipo}>
          <h2>{titulo}</h2>
          <div className="ct-lista">
            <div className="ct-row ct-head"><span>Ordem</span><span>Nome</span><span>Palavras-chave</span><span>No site</span><span>Projetos</span><span /></div>
            {cats.filter(c => c.tipo === tipo).map(c => (
              <form key={c.slug} action={salvarCategoria.bind(null, c.slug)} className="ct-row">
                <input type="hidden" name="tipo" value={c.tipo} />
                <input name="ordem" type="number" defaultValue={c.ordem} aria-label="Ordem" />
                <input name="nome" defaultValue={c.nome} required aria-label="Nome" />
                <textarea name="palavras" rows={1} defaultValue={c.palavras.join(", ")} aria-label="Palavras-chave" />
                <label className="ct-check"><input type="checkbox" name="visivel" defaultChecked={c.visivel} /> visível</label>
                <span className="mute">{conta.get(c.slug) ?? 0}</span>
                <span className="ct-acoes">
                  <button className="btn sm" disabled={!tabela}>Salvar</button>
                  <button className="btn ghost sm" formAction={async () => { "use server"; await apagarCategoria(c.slug); }} disabled={!tabela}>Apagar</button>
                </span>
              </form>
            ))}
          </div>
        </section>
      ))}

      <h2>Nova categoria</h2>
      <form action={criarCategoria} className="ct-row ct-nova">
        <select name="tipo" aria-label="Tipo"><option value="categoria">Categoria</option><option value="setor">Setor / área</option></select>
        <input name="nome" required placeholder="Nome (ex.: Moda)" />
        <textarea name="palavras" rows={1} placeholder="palavras-chave, separadas, por vírgula" />
        <input name="ordem" type="number" defaultValue={100} aria-label="Ordem" />
        <button className="btn primary sm" disabled={!tabela}>Adicionar</button>
      </form>
    </main>
  );
}
