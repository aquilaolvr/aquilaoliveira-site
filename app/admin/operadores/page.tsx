import { requireOwner } from "@/lib/admin";
import { adminEmails } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";
import AdminBar from "@/components/admin/AdminBar";
import { mudarStatus } from "./actions";

export const dynamic = "force-dynamic";

type Op = { email: string; status: "pendente" | "aprovado" | "bloqueado"; aprovado_por: string | null; criado_em: string };
const ORDEM = { pendente: 0, aprovado: 1, bloqueado: 2 } as const;

export default async function Operadores() {
  const { email } = await requireOwner();
  const { data, error } = await serviceClient().from("operators").select("email, status, aprovado_por, criado_em");
  const list = ((data ?? []) as Op[]).sort((a, b) => ORDEM[a.status] - ORDEM[b.status] || b.criado_em.localeCompare(a.criado_em));

  return (
    <main className="adm">
      <AdminBar email={email} isOwner />
      <div className="adm-top"><h1>Operadores</h1></div>
      <p className="mute">Quem pede “Primeiro acesso” aparece aqui como pendente e só entra no painel depois que você aprova.</p>
      {error && <p className="adm-err">Erro ao ler a lista: {error.message}. A migration 0008 já foi rodada no Supabase?</p>}
      {adminEmails.length > 0 && <p className="mute">Já aprovados pela Netlify (ADMIN_EMAILS): {adminEmails.join(", ")}. Para bloquear um deles, peça o acesso aqui e bloqueie.</p>}
      <div className="adm-list">
        {list.map(o => (
          <div key={o.email} className="adm-item" style={{ gridTemplateColumns: "1fr auto auto" }}>
            <span className="adm-info">
              <b>{o.email}</b>
              <small>pedido em {new Date(o.criado_em).toLocaleString("pt-BR")}{o.aprovado_por ? ` · aprovado por ${o.aprovado_por}` : ""}</small>
            </span>
            <span className={`badge ${o.status === "aprovado" ? "b-publicado" : o.status === "pendente" ? "b-rascunho" : "b-falhou"}`}>{o.status}</span>
            <form action={mudarStatus} style={{ display: "flex", gap: 8 }}>
              <input type="hidden" name="email" value={o.email} />
              {o.status !== "aprovado" && <button className="btn primary sm" name="status" value="aprovado">Aprovar</button>}
              {o.status !== "bloqueado" && <button className="btn ghost sm" name="status" value="bloqueado">Bloquear</button>}
            </form>
          </div>
        ))}
        {!list.length && !error && <p className="mute">Nenhum pedido ainda.</p>}
      </div>
    </main>
  );
}
