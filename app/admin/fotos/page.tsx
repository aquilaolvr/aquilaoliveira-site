import AdminBar from "@/components/admin/AdminBar";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import Lote from "./Lote";
import FotoLivreCard from "./FotoLivreCard";

export const dynamic = "force-dynamic";

export default async function Fotos() {
  const { email, isOwner } = await requireAdmin();
  const db = serviceClient();
  const [{ data: projs }, fotos] = await Promise.all([
    db.from("projects").select("id, title, client, status").order("title"),
    db.from("fotos").select("id, url, legenda, mostrar_na_galeria").order("criado_em", { ascending: false }).limit(200),
  ]);
  const projetos = (projs ?? []).filter(p => p.title).map(p => ({
    id: p.id as string, nome: `${p.title}${p.client ? ` · ${p.client}` : ""}${p.status === "publicado" ? "" : " (rascunho)"}`,
  }));
  return (
    <main className="adm">
      <AdminBar email={email} isOwner={isOwner} />
      <div className="adm-top"><h1>Fotos</h1></div>
      <p className="mute">
        Arraste várias fotos de uma vez e marque, em cada uma, o projeto dela ou “Foto livre”.
        Foto ou vídeo de projeto entra na galeria interna do projeto (intercalada com o texto). Fotos também vão para a galeria da home; desmarque “Home” no editor do projeto para deixar só dentro dele.
        Foto livre aparece só na galeria. Elas são convertidas para WebP leve antes de subir.
      </p>
      <Lote projetos={projetos} />
      <h2 className="ft-h2">Fotos livres na galeria</h2>
      {fotos.error && <p className="adm-err">Ainda sem a tabela de fotos: rode a migration 0013 no Supabase.</p>}
      <div className="ft-grid">
        {(fotos.data ?? []).map(f => <FotoLivreCard key={f.id} f={{ id: f.id, url: f.url, legenda: f.legenda ?? "", mostrar: f.mostrar_na_galeria }} />)}
      </div>
      {!fotos.error && !fotos.data?.length && <p className="mute">Nenhuma foto livre ainda.</p>}
    </main>
  );
}
