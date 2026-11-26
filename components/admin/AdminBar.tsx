import Link from "next/link";
import { signOut } from "@/app/admin/actions";

export default function AdminBar({ email }: { email: string }) {
  return (
    <div className="adm-bar">
      <Link href="/admin" className="adm-bar-brand"><span className="op-dot" /> Painel</Link>
      <nav>
        <Link href="/admin">Projetos</Link>
        <Link href="/" target="_blank">Ver site ↗</Link>
      </nav>
      <form action={signOut} className="adm-bar-user"><span>{email}</span><button className="btn ghost sm">Sair</button></form>
    </div>
  );
}
