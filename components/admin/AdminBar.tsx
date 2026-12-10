import Link from "next/link";
import { signOut } from "@/app/admin/actions";

export default function AdminBar({ email, isOwner }: { email: string; isOwner?: boolean }) {
  return (
    <div className="adm-bar">
      <Link href="/admin" className="adm-bar-brand"><span className="op-dot" /> Painel</Link>
      <nav>
        <Link href="/admin/dashboard">Dashboard</Link>
        <Link href="/admin/quadro">Quadro</Link>
        <Link href="/admin/planilha">Planilha</Link>
        <Link href="/admin/categorias">Categorias</Link>
        <Link href="/admin">Projetos</Link>
        <Link href="/admin/fotos">Fotos</Link>
        <Link href="/admin/marcas">Marcas</Link>
        <Link href="/admin/higienizacao">Higienizar</Link>
        {isOwner && <Link href="/admin/operadores">Operadores</Link>}
        <Link href="/" target="_blank">Ver site ↗</Link>
      </nav>
      <form action={signOut} className="adm-bar-user"><span>{email}</span><button className="btn ghost sm">Sair</button></form>
    </div>
  );
}
