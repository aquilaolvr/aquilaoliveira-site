"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { criarAcesso } from "./actions";
import { mediaSrc } from "@/lib/media";

const CLIPS = ["olodum", "festival-de-verao", "afropunk-brasil", "festival-de-verao-uniftc", "salesiano"];

const URL_MSG: Record<string, string> = {
  config: "O Supabase ainda não está configurado. Veja o README (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY).",
  acesso: "Este e-mail não tem acesso ao painel. Fale com o Áquila.",
  pendente: "Seu acesso está aguardando aprovação. Assim que o Áquila aprovar, é só entrar de novo.",
  sessao: "Sua sessão expirou. Entre de novo.",
  link: "O link de recuperação expirou ou já foi usado. Peça outro.",
};

function traduz(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme o seu e-mail antes de entrar (veja a caixa de entrada).";
  if (m.includes("rate limit") || m.includes("too many")) return "Muitas tentativas. Espere um minuto e tente de novo.";
  if (m.includes("fetch") || m.includes("network")) return "Sem conexão com o servidor. Verifique a internet.";
  if (m.includes("supabase") || m.includes("url") || m.includes("key")) return "O painel ainda não está configurado (Supabase). Veja o README.";
  return msg;
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const erroUrl = params.get("erro");
  const [mode, setMode] = useState<"login" | "reset" | "novo">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [lembrar, setLembrar] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "err" | "ok"; text: string } | null>(erroUrl ? { kind: "err", text: URL_MSG[erroUrl] ?? erroUrl } : null);
  const blocked = erroUrl === "config";

  useEffect(() => { try { const e = localStorage.getItem("op-email"); if (e) setEmail(e); if (localStorage.getItem("op-lembrar") === "0") setLembrar(false); } catch {} }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    let error: { message: string } | null = null;
    // "Manter conectado": o proxy lê este cookie para renovar a sessão com (ou sem) validade longa
    document.cookie = `op-lembrar=${lembrar ? "1" : "0"}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
    try { localStorage.setItem("op-lembrar", lembrar ? "1" : "0"); } catch {}
    try { ({ error } = await browserClient(lembrar).auth.signInWithPassword({ email: email.trim(), password })); }
    catch (e) { error = { message: e instanceof Error ? e.message : String(e) }; }
    if (error) { setBusy(false); setMsg({ kind: "err", text: traduz(error.message) }); return; }
    try { localStorage.setItem("op-email", email.trim()); } catch {}
    const de = params.get("de");
    router.replace(de && /^\/admin(\/|$|\?)/.test(de) ? de : "/admin");   // nunca para outro site
    router.refresh();
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    let error: { message: string } | null = null;
    try {
      if (mode === "novo") {
        const r = await criarAcesso(email.trim());
        if (r.config) { setBusy(false); setMsg({ kind: "err", text: URL_MSG.config }); return; }
      }
      ({ error } = await browserClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${location.origin}/admin/auth/callback?next=/admin/redefinir`,
      }));
    } catch (e) { error = { message: e instanceof Error ? e.message : String(e) }; }
    setBusy(false);
    // mesma resposta para e-mail existente ou não (não revela quem é operador)
    setMsg(error && !error.message.toLowerCase().includes("not found")
      ? { kind: "err", text: traduz(error.message) }
      : { kind: "ok", text: mode === "novo"
          ? "Pedido enviado. Chega um link para criar a sua senha em instantes (veja o spam). O painel só abre depois que o Áquila aprovar."
          : "Se este e-mail for de um operador, chega um link para criar uma nova senha em instantes." });
  }

  return (
    <div className="op-card">
      <div className="op-brand"><span className="op-dot" /> Áquila Oliveira</div>
      <h1>{mode === "login" ? <>Área do <em>operador</em></> : mode === "novo" ? <>Primeiro <em>acesso</em></> : <>Recuperar <em>senha</em></>}</h1>
      <p className="op-lead">{mode === "login"
        ? "Entre para revisar rascunhos, gerar thumbs e publicar projetos."
        : mode === "novo"
          ? "Digite o seu e-mail. Enviamos um link para você criar a sua senha, e o acesso ao painel fica aguardando a aprovação do Áquila."
          : "Digite o seu e-mail de operador. Enviamos um link para criar uma senha nova."}</p>

      <form onSubmit={mode === "login" ? login : reset} noValidate>
        <label className="op-field">
          <span>E-mail</span>
          <input type="email" required autoComplete="username" autoFocus value={email}
                 onChange={e => setEmail(e.target.value)} placeholder="voce@aquilaoliveira.com" disabled={blocked} />
        </label>

        {mode === "login" && (
          <label className="op-field">
            <span>Senha</span>
            <div className="op-pass">
              <input type={show ? "text" : "password"} required autoComplete="current-password" value={password}
                     onChange={e => setPassword(e.target.value)} disabled={blocked}
                     onKeyUp={e => setCaps(e.getModifierState("CapsLock"))} />
              <button type="button" onClick={() => setShow(s => !s)} aria-label={show ? "Esconder senha" : "Mostrar senha"}>
                {show ? "Esconder" : "Mostrar"}
              </button>
            </div>
            {caps && <small className="op-warn">Caps Lock ligado</small>}
          </label>
        )}

        {mode === "login" && (
          <label className="op-lembrar">
            <input type="checkbox" checked={lembrar} onChange={e => setLembrar(e.target.checked)} />
            <span>Manter conectado neste aparelho</span>
          </label>
        )}

        <button className="op-submit" disabled={busy || blocked || !email || (mode === "login" && !password)}>
          {busy ? <span className="op-spin" aria-label="Carregando" /> : mode === "login" ? "Entrar" : mode === "novo" ? "Criar meu acesso" : "Enviar link"}
        </button>

        {msg && <p className={msg.kind === "err" ? "op-err" : "op-ok"} role="alert">{msg.text}</p>}
      </form>

      <div className="op-foot">
        {mode === "login"
          ? <span className="op-foot-links">
              <button type="button" onClick={() => { setMode("reset"); setMsg(null); }}>Esqueci a senha →</button>
              <button type="button" onClick={() => { setMode("novo"); setMsg(null); }}>Primeiro acesso →</button>
            </span>
          : <button type="button" onClick={() => { setMode("login"); setMsg(null); }}>← Voltar para o login</button>}
        <Link href="/">Ver o site ↗</Link>
      </div>
    </div>
  );
}

export default function Page() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI(n => (n + 1) % CLIPS.length), 5000); return () => clearInterval(t); }, []);
  return (
    <main className="op">
      <aside className="op-visual" aria-hidden>
        {CLIPS.map((c, n) => (
          <video key={c} className={n === i ? "on" : ""} src={mediaSrc(`/media/video/${c}.mp4`)} muted loop playsInline autoPlay preload={n === i ? "auto" : "none"} />
        ))}
        <div className="op-visual-txt">
          <span className="cap">Portfólio · painel interno</span>
          <p>Coloque o vídeo no Frame.io ou cole um link — a thumb animada sai sozinha.</p>
        </div>
      </aside>
      <section className="op-side"><Suspense><LoginForm /></Suspense></section>
    </main>
  );
}
