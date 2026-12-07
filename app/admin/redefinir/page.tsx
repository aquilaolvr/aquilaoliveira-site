"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";

export default function Redefinir() {
  const router = useRouter();
  const [a, setA] = useState(""); const [b, setB] = useState("");
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  const fraca = a.length > 0 && a.length < 10;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (a !== b) return setErr("As senhas não são iguais.");
    setBusy(true); setErr("");
    const { error } = await browserClient().auth.updateUser({ password: a });
    setBusy(false);
    if (error) setErr(error.message.includes("session") ? "O link expirou. Peça outro na tela de login." : error.message);
    else { router.replace("/admin"); router.refresh(); }
  }
  return (
    <main className="op op-single">
      <section className="op-side">
        <div className="op-card">
          <div className="op-brand"><span className="op-dot" /> Áquila Oliveira</div>
          <h1>Nova <em>senha</em></h1>
          <p className="op-lead">Use pelo menos 10 caracteres.</p>
          <form onSubmit={submit}>
            <label className="op-field"><span>Nova senha</span><input type="password" autoComplete="new-password" value={a} onChange={e => setA(e.target.value)} required minLength={10} autoFocus /></label>
            {fraca && <small className="op-warn">Ainda curta demais.</small>}
            <label className="op-field"><span>Repita a senha</span><input type="password" autoComplete="new-password" value={b} onChange={e => setB(e.target.value)} required /></label>
            <button className="op-submit" disabled={busy || a.length < 10 || !b}>{busy ? <span className="op-spin" /> : "Salvar e entrar"}</button>
            {err && <p className="op-err" role="alert">{err}</p>}
          </form>
        </div>
      </section>
    </main>
  );
}
