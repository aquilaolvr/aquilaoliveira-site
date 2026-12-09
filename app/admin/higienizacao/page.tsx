import AdminBar from "@/components/admin/AdminBar";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import { sugerirTodos } from "@/lib/higiene";
import Revisao, { type Linha } from "./Revisao";

export const dynamic = "force-dynamic";

export default async function Higienizacao() {
  const { email, isOwner } = await requireAdmin();
  const db = serviceClient();
  const [{ data, error }, { data: marcas }, { data: usadas }] = await Promise.all([
    db.from("projects").select("id, title, client, status, source, dados_base").order("created_at", { ascending: false }),
    db.from("marcas").select("id, nome, mostrar_no_site, logo_url"),
    db.from("projects").select("marca_id").not("marca_id", "is", null),
  ]);
  const lista = (data ?? []).map(p => ({
    id: p.id as string, title: p.title as string | null, client: p.client as string | null, status: p.status as string,
    original: (p.dados_base as Record<string, unknown> | null)?.titulo_original as string | undefined, notion: p.source === "notion",
  }));
  const linhas: Linha[] = sugerirTodos(lista)
    .filter(x => x.s.mudaTitulo || x.s.mudaCliente)
    .map(x => ({ id: x.p.id, status: x.p.status, tituloAtual: x.p.title ?? "", clienteAtual: x.p.client ?? "", original: x.p.original ?? "",
      title: x.s.title, client: x.s.client ?? "" }));
  const emUso = new Set((usadas ?? []).map(u => u.marca_id as string));
  const soltas = (marcas ?? []).filter(m => !emUso.has(m.id as string) && !m.mostrar_no_site && !m.logo_url)
    .map(m => ({ id: m.id as string, nome: m.nome as string }));

  return (
    <main className="adm">
      <AdminBar email={email} isOwner={isOwner} />
      <div className="adm-top"><h1>Higienização dos nomes</h1></div>
      <p className="mute">
        Sugestões para tirar os códigos do Notion dos títulos (data, PHA, IDW, VT…) e juntar grafias do mesmo cliente
        (ex.: HILTON e HC viram Hilton Coelho). Nada muda até você clicar em “Aplicar”. Edite o que quiser antes, desmarque o que não quer.
        O link (slug) não muda, então páginas já publicadas continuam no mesmo endereço. O nome original fica guardado.
      </p>
      {error && <p className="adm-err">Erro ao ler o banco: {error.message}</p>}
      <Revisao linhas={linhas} soltas={soltas} />
    </main>
  );
}
