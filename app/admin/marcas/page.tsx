import AdminBar from "@/components/admin/AdminBar";
import SubmitButton from "@/components/admin/SubmitButton";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import { criarMarca } from "./actions";
import MarcaCard, { type MarcaUI } from "./MarcaCard";

export const dynamic = "force-dynamic";

const FILTROS = [["", "Todas"], ["agencia", "Agências e produtoras"], ["site", "No site"], ["pendente", "Sem logo"], ["automatico", "Para aprovar"], ["aprovado", "Aprovadas"]] as const;

export default async function Marcas({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f } = await searchParams;
  const { email, isOwner } = await requireAdmin();
  const db = serviceClient();
  const [{ data, error }, { data: projs }] = await Promise.all([
    db.from("marcas").select("*").order("mostrar_no_site", { ascending: false }).order("ordem", { ascending: true, nullsFirst: false }).order("nome"),
    db.from("projects").select("marca_id").not("marca_id", "is", null),
  ]);
  const conta = new Map<string, number>();
  for (const p of projs ?? []) conta.set(p.marca_id as string, (conta.get(p.marca_id as string) ?? 0) + 1);
  const todas = (data ?? []).map(m => ({
    id: m.id, nome: m.nome, site: m.site ?? "", logo_url: m.logo_url ?? "", logo_status: m.logo_status,
    mostrar_no_site: m.mostrar_no_site, ordem: m.ordem == null ? "" : String(m.ordem), tipo: m.tipo ?? "marca", projetos: conta.get(m.id) ?? 0,
  })) as MarcaUI[];
  const lista = todas.filter(m => !f ? true : f === "site" ? m.mostrar_no_site : f === "agencia" ? m.tipo === "agencia" : m.logo_status === f);
  const noSite = todas.filter(m => m.mostrar_no_site && m.logo_status === "aprovado").length;

  return (
    <main className="adm">
      <AdminBar email={email} isOwner={isOwner} />
      <div className="adm-top"><h1>Marcas</h1></div>
      <p className="mute">
        {noSite} logos aparecendo no site. “Buscar logo” procura no Brandfetch (pelo site da marca) e na Wikimedia (pelo nome);
        o que vier precisa ser aprovado. PNG subido à mão já entra aprovado. No site, os logos aparecem em branco e ganham cor ao passar o mouse.
      </p>
      {error && <p className="adm-err">Erro ao ler as marcas: {error.message}. A migration 0010 já foi rodada no Supabase?</p>}

      <form action={criarMarca} className="adm-search">
        <input name="nome" placeholder="Nova marca (nome)" required />
        <input name="site" placeholder="site, ex.: globo.com (opcional)" />
        <SubmitButton className="btn primary" pendingText="Criando…">Adicionar marca</SubmitButton>
      </form>
      <nav className="mc-filtros">
        {FILTROS.map(([k, l]) => <a key={k} href={k ? `/admin/marcas?f=${k}` : "/admin/marcas"} className={(f ?? "") === k ? "on" : ""}>{l}</a>)}
      </nav>
      <div className="mc-grid">{lista.map(m => <MarcaCard key={m.id} m={m} />)}</div>
      {!lista.length && !error && <p className="mute">Nenhuma marca neste filtro.</p>}
    </main>
  );
}
