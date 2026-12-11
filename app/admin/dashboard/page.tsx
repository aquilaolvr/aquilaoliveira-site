import Link from "next/link";
import AdminBar from "@/components/admin/AdminBar";
import { requireAdmin } from "@/lib/admin";
import { getObrigatorios } from "@/lib/quadro-config";
import { serviceClient } from "@/lib/supabase/server";
import { detect } from "@/lib/plataforma";
import Atualizar from "./Atualizar";
import AcessosSite from "./AcessosSite";
import { camposDe, resumo } from "@/lib/quadro";

export const dynamic = "force-dynamic";

type R = Record<string, unknown>;
const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
const fmt = (n: number) => n >= 1e6 ? `${(n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`
  : n >= 1e4 ? `${Math.round(n / 1e3).toLocaleString("pt-BR")} mil` : n.toLocaleString("pt-BR");

function plataforma(p: { video_url: string | null; instagram_media_id: string | null; results: R }) {
  const f = String(p.results?.fonte ?? "");
  if (/insta/i.test(f) || p.instagram_media_id) return "Instagram";
  if (/youtube/i.test(f)) return "YouTube";
  if (/vimeo/i.test(f)) return "Vimeo";
  const d = p.video_url ? detect(p.video_url)?.name : null;
  return d && ["YouTube", "Vimeo", "Instagram"].includes(d) ? d : "Outros";
}

function Barras({ itens, total }: { itens: { k: string; v: number; sub?: string; href?: string }[]; total?: number }) {
  const max = Math.max(1, ...itens.map(i => i.v));
  return (
    <ul className="db-barras">
      {itens.map(i => (
        <li key={i.k}>
          <span className="db-rot">{i.href ? <Link href={i.href}>{i.k}</Link> : i.k}{i.sub && <small>{i.sub}</small>}</span>
          <span className="db-trilho"><span style={{ width: `${(i.v / max) * 100}%` }} /></span>
          <span className="db-val">{fmt(i.v)}{total ? <small> {Math.round((i.v / total) * 100)}%</small> : null}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ aba?: string; dias?: string }> }) {
  const [{ email, isOwner }, sp] = await Promise.all([requireAdmin(), searchParams]);
  const aba = sp.aba === "acessos" ? "acessos" : "portfolio";
  const diasNum = Number(sp.dias);
  const dias: 7 | 30 | 90 = diasNum === 7 ? 7 : diasNum === 90 ? 90 : 30;

  if (aba === "acessos") {
    return (
      <main className="adm">
        <AdminBar email={email} isOwner={isOwner} />
        <div className="adm-top">
          <h1>Dashboard</h1>
        </div>
        <nav className="db-tabs" aria-label="Abas do dashboard">
          <Link href="/admin/dashboard">Portfólio</Link>
          <Link href={`/admin/dashboard?aba=acessos&dias=${dias}`} className="is-on" aria-current="page">Acessos do site</Link>
        </nav>
        <p className="mute">Visitas, origem, tempo ativo, cliques em projetos, carrossel 3D, filtros, vídeos e saúde do site (coleta própria, sem cookies).</p>
        <AcessosSite dias={dias} />
      </main>
    );
  }

  const obrig = await getObrigatorios();
  const { data, error } = await serviceClient().from("projects")
    .select("*")
    .limit(2000);
  const ps = (data ?? []).map(p => ({ ...p, results: (p.results ?? {}) as R, plat: "" }));
  for (const p of ps) p.plat = plataforma(p);
  const pub = ps.filter(p => p.status === "publicado");
  const rasc = ps.filter(p => p.status === "rascunho");
  const semFinal = rasc.filter(p => !p.video_url).length;

  // Quadro de publicações: publicados com algo ausente (vermelho = obrigatório, cinza = em aberto), os mais incompletos primeiro
  const quadro = pub.map(p => { const campos = camposDe(p as never, obrig); return { p, campos, r: resumo(campos) }; })
    .filter(x => x.campos.some(c => c.cor !== "ok"))
    .sort((a, b) => b.r.faltam - a.r.faltam || a.r.feitos - b.r.feitos);
  const completos = pub.length - quadro.length;

  const comViews = ps.filter(p => num(p.results.views) > 0);
  const totalViews = comViews.reduce((s, p) => s + num(p.results.views), 0);
  const soma = (k: string, lista = ps) => lista.reduce((s, p) => s + num(p.results[k]), 0);
  const porPlat = ["YouTube", "Instagram", "Vimeo", "Outros"]
    .map(k => ({ k, v: comViews.filter(p => p.plat === k).reduce((s, p) => s + num(p.results.views), 0),
      sub: `${comViews.filter(p => p.plat === k).length} projetos` }))
    .filter(x => x.v > 0);
  const top = [...comViews].sort((a, b) => num(b.results.views) - num(a.results.views)).slice(0, 10);
  const ig = ps.filter(p => p.plat === "Instagram" && (num(p.results.views) || num(p.results.curtidas)));
  const igTop = [...ig].sort((a, b) => num(b.results.views) - num(a.results.views)).slice(0, 8);
  const anos = new Map<string, number>();
  for (const p of pub) anos.set(p.year || "sem ano", (anos.get(p.year || "sem ano") ?? 0) + 1);
  const porAno = [...anos.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([k, v]) => ({ k, v }));
  const clientes = new Map<string, number>();
  for (const p of pub) if (p.client) clientes.set(p.client, (clientes.get(p.client) ?? 0) + 1);
  const porCliente = [...clientes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ k, v }));
  const ultima = ps.map(p => String(p.results.atualizado_em ?? "")).filter(Boolean).sort().pop();

  const kpis: [string, string, string?][] = [
    ["Publicados", String(pub.length), `${ps.length} no total`],
    ["Rascunhos", String(rasc.length), `${semFinal} sem projeto final`],
    ["Views somadas", fmt(totalViews), `${comViews.length} projetos com número`],
    ["Views no Instagram", fmt(soma("views", ig)), `${ig.length} posts`],
    ["Curtidas", fmt(soma("curtidas")), "todas as plataformas"],
    ["Alcance (Instagram)", fmt(soma("alcance", ig)), "contas únicas"],
  ];

  return (
    <main className="adm">
      <AdminBar email={email} isOwner={isOwner} />
      <div className="adm-top">
        <h1>Dashboard</h1>
        <Atualizar />
      </div>
      <nav className="db-tabs" aria-label="Abas do dashboard">
        <Link href="/admin/dashboard" className="is-on" aria-current="page">Portfólio</Link>
        <Link href="/admin/dashboard?aba=acessos&dias=30">Acessos do site</Link>
      </nav>
      <p className="mute">
        Números públicos de YouTube e Vimeo e os do Instagram da sua conta (views, não só curtidas), atualizados sozinhos 1x por dia.
        {ultima ? ` Última conferência: ${new Date(ultima).toLocaleString("pt-BR", { timeZone: "America/Bahia" })}.` : " Ainda sem conferência automática."}
      </p>
      {error && <p className="adm-err">Erro ao ler o banco: {error.message}</p>}

      <section className="db-kpis">
        {kpis.map(([k, v, s]) => <div key={k} className="db-kpi"><span>{k}</span><b>{v}</b>{s && <small>{s}</small>}</div>)}
      </section>

      <section className="db-card db-quadro">
        <div className="adm-top">
          <h2>Quadro de publicações</h2>
          <Link className="btn ghost sm" href="/admin/quadro">Abrir quadro completo</Link>
        </div>
        <p className="mute">{completos} de {pub.length} publicados completos · {quadro.length} com itens ausentes. Verde = feito · cinza = em aberto · vermelho = obrigatório que falta.</p>
        {quadro.length === 0 ? <p className="mute">Todos os publicados estão completos.</p> : (
          <div className="qd-grid">
            {quadro.map(({ p, campos, r }) => (
              <article key={p.id} className="qd-card">
                <div className="qd-thumb">{p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" /> : <span>sem thumb</span>}</div>
                <div className="qd-body">
                  <h3><Link href={`/admin/projetos/${p.id}`}>{p.title || "(sem título)"}</Link></h3>
                  <small className="mute">{[p.client, p.year].filter(Boolean).join(" · ") || "—"} · {r.feitos}/{r.total} obrigatórios</small>
                  <ul className="qd-campos">
                    {campos.map(c => <li key={c.key} className={`qd-${c.cor}`} title={c.dica ?? (c.obrigatorio ? "Obrigatório" : "Opcional")}>{c.label}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="db-grid">
        <section className="db-card db-largo">
          <h2>Mais vistos</h2>
          {top.length ? (
            <ol className="db-top">
              {top.map((p, n) => (
                <li key={p.id}>
                  <span className="db-n">{String(n + 1).padStart(2, "0")}</span>
                  {p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" /> : <span className="db-semcapa" />}
                  <span className="db-tit"><Link href={`/admin/projetos/${p.id}`}>{p.title || "(sem título)"}</Link><small>{p.client || "—"} · {p.plat}{p.status !== "publicado" ? " · rascunho" : ""}</small></span>
                  <span className="db-trilho"><span style={{ width: `${(num(p.results.views) / num(top[0].results.views)) * 100}%` }} /></span>
                  <b>{fmt(num(p.results.views))}</b>
                </li>
              ))}
            </ol>
          ) : <p className="mute">Nenhum projeto com views ainda.</p>}
        </section>

        <section className="db-card">
          <h2>Views por plataforma</h2>
          {porPlat.length ? <Barras itens={porPlat} total={totalViews} /> : <p className="mute">Sem números ainda.</p>}
        </section>

        <section className="db-card">
          <h2>Instagram: views × curtidas</h2>
          {igTop.length ? (
            <ul className="db-ig">
              {igTop.map(p => (
                <li key={p.id}>
                  {p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" /> : <span className="db-semcapa" />}
                  <span className="db-tit"><Link href={`/admin/projetos/${p.id}`}>{p.title || "(sem título)"}</Link></span>
                  <span className="db-par"><b>{fmt(num(p.results.views))}</b> views</span>
                  <span className="db-par mute">{fmt(num(p.results.curtidas))} curtidas</span>
                </li>
              ))}
            </ul>
          ) : <p className="mute">Os números do Instagram chegam depois da primeira atualização (precisa do INSTAGRAM_ACCESS_TOKEN no GitHub).</p>}
        </section>

        <section className="db-card">
          <h2>Publicados por ano</h2>
          {porAno.length ? <Barras itens={porAno} /> : <p className="mute">Nenhum publicado.</p>}
        </section>

        <section className="db-card">
          <h2>Clientes com mais projetos no site</h2>
          {porCliente.length ? <Barras itens={porCliente} /> : <p className="mute">Nenhum publicado.</p>}
        </section>
      </div>
    </main>
  );
}
