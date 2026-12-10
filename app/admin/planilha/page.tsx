import AdminBar from "@/components/admin/AdminBar";
import { requireAdmin } from "@/lib/admin";
import { getObrigatorios } from "@/lib/quadro-config";
import { getCategoriasAdmin } from "@/lib/categorias";
import { serviceClient } from "@/lib/supabase/server";
import Planilha, { type Linha } from "./Planilha";

export const dynamic = "force-dynamic";
export const metadata = { title: "Planilha" };

export default async function PlanilhaPage() {
  const { email, isOwner } = await requireAdmin();
  const { data, error } = await serviceClient().from("projects").select("*").order("updated_at", { ascending: false }).limit(2000);
  const linhas = (data ?? []) as Linha[];
  return (
    <main className="adm adm-wide">
      <AdminBar email={email} isOwner={isOwner} />
      <h1>Planilha</h1>
      <p className="mute">Edite direto nas células: salva sozinho ao sair do campo. As cores mostram o que falta (verde feito · cinza em aberto · vermelho obrigatório). Em "Configurar" você escolhe as colunas e o que é obrigatório.</p>
      {error && <p className="adm-err">Erro ao ler o banco: {error.message}</p>}
      <Planilha linhas={linhas} obrigatorios={await getObrigatorios()} cats={(await getCategoriasAdmin()).cats} />
    </main>
  );
}
