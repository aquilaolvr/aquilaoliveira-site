import Link from "next/link";
import { agregarAcessos, fmtDuracao, type BarraItem, type SiteEventRow } from "@/lib/analytics";
import { serviceClient } from "@/lib/supabase/server";

const VITRINE_LABEL: Record<string, string> = {
  carrossel: "Carrossel 3D (home)",
  galeria: "Galeria (/projetos)",
  memorias: "Memórias (abertura /projetos)",
  selecionados: "Selecionados em vídeo",
  proximo: "Próximo projeto",
};

const fmt = (n: number) => n.toLocaleString("pt-BR");

function Barras({ itens, total }: { itens: BarraItem[]; total?: number }) {
  const max = Math.max(1, ...itens.map(i => i.v));
  return (
    <ul className="db-barras">
      {itens.map(i => (
        <li key={i.k}>
          <span className="db-rot">{i.k}{i.sub && <small>{i.sub}</small>}</span>
          <span className="db-trilho"><span style={{ width: `${(i.v / max) * 100}%` }} /></span>
          <span className="db-val">{fmt(i.v)}{total ? <small> {Math.round((i.v / total) * 100)}%</small> : null}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function AcessosSite({ dias }: { dias: 7 | 30 | 90 }) {
  const desde = new Date(Date.now() - dias * 86400_000).toISOString();
  const db = serviceClient();
  const [{ data, error }, { data: projs }] = await Promise.all([
    db.from("site_events")
      .select("id, criado_em, sessao, evento, pagina, origem, referrer, dispositivo, dados")
      .gte("criado_em", desde)
      .order("criado_em", { ascending: false })
      .limit(20000),
    db.from("projects").select("id, slug, title").limit(500),
  ]);

  const tabelaAusente = error?.code === "42P01" || error?.code === "PGRST205" || /site_events/i.test(error?.message ?? "");
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID || "zre5vx6pmu"; // mesmo ID padrão de components/Analytics.tsx

  if (tabelaAusente) {
    return (
      <section className="db-card db-aviso">
        <h2>Ative a coleta de acessos no Supabase</h2>
        <p className="mute">
          O código já está pronto, mas a tabela <code>site_events</code> ainda não existe no banco.
          Abra o <strong>Supabase → SQL Editor</strong>, cole o conteúdo de <code>supabase/migrations/0028_analytics.sql</code> e clique em <strong>Run</strong>.
          Assim que rodar, os acessos do site passam a aparecer aqui em tempo real.
        </p>
      </section>
    );
  }

  const rows = (data ?? []) as SiteEventRow[];
  const r = agregarAcessos(rows);
  const bySlug = new Map((projs ?? []).map(p => [String(p.slug), { id: String(p.id), title: String(p.title || p.slug) }]));

  const kpis: [string, string, string?][] = [
    ["Visitas", fmt(r.visitas), `últimos ${dias} dias`],
    ["Sessões", fmt(r.sessoes), `${r.celularPct}% no celular`],
    ["Tempo médio", fmtDuracao(r.tempoMedioSeg), "ativo por página"],
    ["Projetos abertos", fmt(r.projetosAbertos), `${fmt(r.cliquesProjeto)} cliques internos`],
    ["Carrossel 3D", fmt(r.interacoesCarrossel), r.carrosselMsMedio ? `pronto em ${r.carrosselMsMedio} ms` : "arrastes e setas"],
    ["Vídeos", fmt(r.videoResumo.plays + r.videoResumo.som), `${fmt(r.videoResumo.som)} ligaram o som`],
  ];

  const vitrines = r.cliquesPorVitrine.map(i => ({ ...i, k: VITRINE_LABEL[i.k] ?? i.k }));
  const retencaoVideo: BarraItem[] = ([25, 50, 75, 100] as const).map(m => ({ k: `Assistiu ${m}%`, v: r.videoResumo.marcos[m] }));
  const temRetencaoVideo = retencaoVideo.some(i => i.v > 0);
  const temScroll = r.scrollMarcos.some(i => i.v > 0);

  return (
    <>
      <div className="db-subbar">
        <div className="db-periodos" role="group" aria-label="Período">
          {([7, 30, 90] as const).map(d => (
            <Link key={d} href={`/admin/dashboard?aba=acessos&dias=${d}`} className={`btn sm${dias === d ? " primary" : " ghost"}`}>
              {d} dias
            </Link>
          ))}
        </div>
        {clarityId && (
          <a className="btn ghost sm" href={`https://clarity.microsoft.com/projects/view/${clarityId}/dashboard`} target="_blank" rel="noopener">
            Mapas de calor (Clarity) ↗
          </a>
        )}
      </div>

      {error && <p className="adm-err">Erro ao ler eventos: {error.message}</p>}

      <section className="db-kpis">
        {kpis.map(([k, v, s]) => <div key={k} className="db-kpi"><span>{k}</span><b>{v}</b>{s && <small>{s}</small>}</div>)}
      </section>

      {rows.length === 0 ? (
        <section className="db-card">
          <h2>Aguardando os primeiros acessos</h2>
          <p className="mute">Nenhum evento registrado nos últimos {dias} dias. Assim que visitantes navegarem pelo site público (fora do /admin), os dados aparecem aqui automaticamente.</p>
        </section>
      ) : (
        <div className="db-grid">
          <section className="db-card">
            <h2>Por onde chegam (sessões)</h2>
            {r.porOrigem.length ? <Barras itens={r.porOrigem} total={r.sessoes} /> : <p className="mute">Sem dados ainda.</p>}
          </section>

          <section className="db-card">
            <h2>De onde abrem os projetos</h2>
            {vitrines.length ? <Barras itens={vitrines} total={r.cliquesProjeto} /> : <p className="mute">Nenhum clique em projeto ainda.</p>}
          </section>

          <section className="db-card db-largo">
            <h2>Projetos mais abertos no site</h2>
            {r.projetosMaisAbertos.length ? (
              <ul className="db-barras">
                {r.projetosMaisAbertos.map(item => {
                  const max = Math.max(1, r.projetosMaisAbertos[0].v);
                  const info = bySlug.get(item.k);
                  return (
                    <li key={item.k}>
                      <span className="db-rot">
                        {info ? <Link href={`/admin/projetos/${info.id}`}>{info.title}</Link> : item.k}
                        {item.sub && <small>{item.sub}</small>}
                      </span>
                      <span className="db-trilho"><span style={{ width: `${(item.v / max) * 100}%` }} /></span>
                      <span className="db-val">{fmt(item.v)}</span>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="mute">Nenhuma página de projeto aberta no período.</p>}
          </section>

          <section className="db-card">
            <h2>Páginas mais visitadas</h2>
            {r.paginasMaisVistas.length ? <Barras itens={r.paginasMaisVistas} total={r.visitas} /> : <p className="mute">Sem visitas ainda.</p>}
          </section>

          <section className="db-card">
            <h2>Cliques em navegação, redes e rádio</h2>
            {r.navegacaoCliques.length ? <Barras itens={r.navegacaoCliques} /> : <p className="mute">Nenhum clique registrado ainda.</p>}
          </section>

          <section className="db-card">
            <h2>Filtros mais usados (/projetos)</h2>
            {r.filtrosMaisUsados.length ? <Barras itens={r.filtrosMaisUsados} /> : <p className="mute">Nenhum filtro usado no período.</p>}
          </section>

          <section className="db-card">
            <h2>Consumo de vídeo (retenção)</h2>
            {temRetencaoVideo ? <Barras itens={retencaoVideo} /> : <p className="mute">Sem progresso de vídeo registrado ainda.</p>}
            {r.videoResumo.porProjeto.length > 0 && (
              <>
                <p className="mute" style={{ marginTop: 14, marginBottom: 8 }}>Interações por vídeo (play + som):</p>
                <Barras itens={r.videoResumo.porProjeto} />
              </>
            )}
          </section>

          <section className="db-card">
            <h2>Profundidade de rolagem</h2>
            {temScroll ? <Barras itens={r.scrollMarcos} /> : <p className="mute">Sem eventos de rolagem ainda.</p>}
          </section>

          <section className="db-card">
            <h2>Saúde do site (404 e erros de vídeo)</h2>
            {r.erros404.length === 0 && r.errosVideo.length === 0 ? (
              <p className="mute">Nenhum 404 nem erro de vídeo registrado nos últimos {dias} dias.</p>
            ) : (
              <>
                {r.erros404.length > 0 && (
                  <>
                    <p className="mute" style={{ marginBottom: 8 }}>Links 404 tentados:</p>
                    <Barras itens={r.erros404} />
                  </>
                )}
                {r.errosVideo.length > 0 && (
                  <>
                    <p className="mute" style={{ marginTop: r.erros404.length ? 14 : 0, marginBottom: 8 }}>Falhas ao carregar vídeo:</p>
                    <Barras itens={r.errosVideo} />
                  </>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
