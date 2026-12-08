import { requireOwner } from "@/lib/admin";
import { adminEmails } from "@/lib/env";
import { serviceClient } from "@/lib/supabase/server";
import AdminBar from "@/components/admin/AdminBar";
import { decidir } from "./actions";

export const dynamic = "force-dynamic";

type Op = { email: string; status: "pendente" | "aprovado" | "bloqueado"; aprovado_por: string | null; criado_em: string };
const ORDEM = { pendente: 0, aprovado: 1, bloqueado: 2 } as const;

export default async function Operadores() {
  const { email } = await requireOwner();
  const { data, error } = await serviceClient().from("operators").select("email, status, aprovado_por, criado_em").limit(500);
  const rows = (data ?? []) as Op[];
  const noBanco = new Set(rows.map(r => r.email));
  // ADMIN_EMAILS sem linha na tabela = "já aprovados" (continuam entrando); dá para bloquear daqui
  const legado: Op[] = adminEmails.filter(e => !noBanco.has(e)).map(e => ({ email: e, status: "aprovado", aprovado_por: "ADMIN_EMAILS", criado_em: "" }));
  const lista = [...rows, ...legado].sort((a, b) => ORDEM[a.status] - ORDEM[b.status] || a.email.localeCompare(b.email));

  return (
    <main className="adm">
      <AdminBar email={email} owner />
      <div className="adm-top"><h1>Operadores</h1></div>
      {error && <p className="adm-err">Erro ao ler o banco: {error.message} (aplicou a migração 0006_operators.sql?)</p>}
      {!lista.length && <p className="adm-small">Ninguém pediu acesso ainda.</p>}
      <div className="adm-list">
        {lista.map(o => (
          <form key={o.email} action={decidir} className="adm-item adm-op">
            <input type="hidden" name="email" value={o.email} />
            <span className="adm-info">
              <b>{o.email}</b>
              <small>{[o.criado_em && `pediu em ${new Date(o.criado_em).toLocaleString("pt-BR")}`, o.aprovado_por && `por ${o.aprovado_por}`].filter(Boolean).join(" · ") || "—"}</small>
            </span>
            <span className={`badge b-op-${o.status}`}>{o.status}</span>
            <span className="adm-op-btns">
              {o.status !== "aprovado" && <button className="btn primary sm" name="status" value="aprovado">Aprovar</button>}
              {o.status !== "bloqueado" && <button className="btn ghost sm" name="status" value="bloqueado">Bloquear</button>}
            </span>
          </form>
        ))}
      </div>
      <p className="adm-small">Quem está em <code>ADMIN_EMAILS</code> aparece como aprovado e continua entrando; “Bloquear” vale mesmo para eles.
        O dono (<code>OWNER_EMAILS</code>) sempre entra.</p>
    </main>
  );
}
