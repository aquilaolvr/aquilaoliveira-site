import { midiasDe } from "@/lib/midias";
import Link from "next/link";
import { notFound } from "next/navigation";
import Thumb from "@/components/Thumb";
import { requireAdmin } from "@/lib/admin";
import { serviceClient } from "@/lib/supabase/server";
import type { JobLog, Project } from "@/lib/types";
import AdminBar from "@/components/admin/AdminBar";
import AutoRefresh from "@/components/admin/AutoRefresh";
import LinkField from "@/components/admin/LinkField";
import SubmitButton from "@/components/admin/SubmitButton";
import { regenerateSuggestion, regenerateThumb, retryIngest, saveProject, thumbFromLink } from "../../actions";
import Editor from "./Editor";
import UseSuggestion from "./UseSuggestion";

export const dynamic = "force-dynamic";

const OK: Record<string, string> = {
  save: "Salvo.", publish: "Publicado — aparece no site em até 1 minuto.", unpublish: "Voltou para rascunho.",
  thumb: "Nova thumb pedida — sai em alguns minutos.", ingest: "Nova tentativa na fila.", suggest: "Nova sugestão pedida.",
  link: "Baixando o vídeo e gerando a thumb automaticamente — leva alguns minutos.",
  auto: "Salvo. Como o projeto ganhou um link de vídeo e não tinha thumb, a thumb automática já foi pedida.",
  ocupado: "Já existe uma thumb sendo gerada para este projeto. Espere terminar.",
  espera: "Pedido na fila, mas o painel não conseguiu acordar o worker (falta o GITHUB_DISPATCH_TOKEN na Cloudflare). Ele só roda no próximo ciclo automático do GitHub, que pode levar horas.",
};

export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { email, isOwner } = await requireAdmin();
  const { id } = await params; const { ok, erro } = await searchParams;
  const db = serviceClient();
  // as três consultas saem juntas (em paralelo), não uma esperando a outra
  const [{ data }, { data: logs }, { data: jobs }, { data: marcas }] = await Promise.all([
    db.from("projects").select("*").eq("id", id).maybeSingle(),
    db.from("job_logs").select("id, level, step, message, created_at").eq("project_id", id).order("id", { ascending: false }).limit(40),
    db.from("jobs").select("id, kind, status, error").eq("project_id", id).in("status", ["pendente", "rodando"]),
    db.from("marcas").select("*").order("nome"),
  ]);
  if (!data) notFound();
  const p = data as Project;
  // opções dos campos Cliente e Agência / produtora (tabela marcas; antes da 0012 não há "tipo")
  const todas = (marcas ?? []) as { id: string; nome: string; tipo?: string }[];
  const opcoes = {
    clientes: todas.map(({ id, nome }) => ({ id, nome })),
    agencias: todas.filter(m => m.tipo === "agencia").map(({ id, nome }) => ({ id, nome })),
  };
  const nomeDe = (id?: string | null) => todas.find(m => m.id === id)?.nome ?? "";
  const agencia = nomeDe(p.agencia_id), produtora = nomeDe(p.produtora_id);
  const fromFrameio = !!p.frameio_file_id;
  const hasSource = fromFrameio || !!(p.thumb_source_url || p.video_url);
  const busy = p.status === "processando" || (jobs?.length ?? 0) > 0;
  const info = p.link_info || {};
  const db_ = (p.dados_base ?? {}) as Record<string, unknown>;
  const txt = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  const dt = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(8, 10) + "/" + v.slice(5, 7) + "/" + v.slice(0, 4) : "—");
  // só abre links https (o campo vem da planilha; a pasta às vezes traz texto depois do link)
  const https = (v: unknown) => { const m = typeof v === "string" ? v.match(/https:\/\/[^\s]+/) : null; return m ? m[0] : null; };
  const notion = https(db_.notion_url), pasta = https(db_.link_arquivos);

  return (
    <main className="adm">
      <AdminBar email={email} isOwner={isOwner} />
      <p><Link href="/admin" className="cap">← Projetos</Link></p>
      <div className="adm-top">
        <h1>{p.title || p.suggested_title || p.frameio_file_name || "Sem título"}</h1>
        <span className={`badge b-${p.status}`}>{p.status}</span>
      </div>
      {ok && OK[ok] && <p className="adm-ok">{OK[ok]}</p>}
      {p.status === "falhou" && <p className="adm-err"><b>Falhou:</b> {p.error}</p>}
      {erro === "link" && <p className="adm-err">Link inválido — use um endereço completo começando com https://</p>}
      {busy && <AutoRefresh />}

      <div className="ed-wrap">
        <Editor key={p.updated_at} opcoes={opcoes} p={{
          id, status: p.status, slug: p.slug ?? "", title: p.title ?? "", number: p.number ?? "", year: p.year ?? "", client: p.client ?? "",
          category: p.category ?? "", subgroup: p.subgroup ?? "", role: p.role ?? "", description: p.description ?? "", ficha: p.ficha_tecnica ?? "",
          video_url: p.video_url ?? "", cover_url: p.cover_url ?? "", clip_url: p.clip_mp4_url ?? "", stills: p.stills ?? [], midias: midiasDe(p),
          sort_order: p.sort_order == null ? "" : String(p.sort_order), featured: p.featured,
          results: (p.results ?? {}) as Record<string, number | string>,
          tituloOriginal: String(p.dados_base?.titulo_original ?? ""), agencia, produtora, bloqueado: p.status === "processando" || p.status === "falhou",
          orientacao: p.orientation_manual && (p.orientation === "h" || p.orientation === "v") ? p.orientation : "auto",
          video_w: p.video_width ?? null, video_h: p.video_height ?? null,
          orientacaoNoBanco: "orientation_manual" in p,
        }} />

        {/* Thumb automática e sugestões (continua como antes) */}
        <details className="ed-block">
          <summary><span>4</span> Thumb automática e sugestões <em>opcional</em></summary>
          <div className="ed-body">
            <div className="adm-media"><Thumb p={p} autoPlay /></div>
            {hasSource && (
              <div className="adm-actions">
                <form action={regenerateThumb}><input type="hidden" name="id" value={id} /><SubmitButton disabled={busy} pendingText="Pedindo…">↻ Gerar nova thumb</SubmitButton></form>
                {p.status === "falhou" && fromFrameio && <form action={retryIngest}><input type="hidden" name="id" value={id} /><SubmitButton>Tentar de novo</SubmitButton></form>}
              </div>
            )}
            {!fromFrameio && (
              <form action={thumbFromLink} className="adm-linkbox">
                <input type="hidden" name="id" value={id} />
                <span className="cap">Vídeo de origem da thumb</span>
                <LinkField defaultValue={p.thumb_source_url || p.video_url || ""} />
                <SubmitButton className="btn primary" disabled={busy} pendingText="Pedindo…">
                  {p.clip_mp4_url ? "Gerar thumb deste link" : p.status === "falhou" ? "Tentar de novo com este link" : "Gerar thumb automática"}
                </SubmitButton>
                <small className="mute">Baixa o vídeo, sorteia 5 trechos de 1 s e monta a thumb de 5 s na proporção original do vídeo (vertical continua vertical, sem cortes). A capa escolhida à mão é mantida. Sem salvar antes, alterações não salvas do editor acima não entram.</small>
              </form>
            )}
            {Object.keys(info).length > 0 && (
              <div className="adm-info-box">
                <span className="cap">Dados públicos do link</span>
                <dl>
                  {info.plataforma && <><dt>Plataforma</dt><dd>{info.plataforma}</dd></>}
                  {info.titulo && <><dt>Título</dt><dd>{info.titulo}</dd></>}
                  {info.canal && <><dt>Canal</dt><dd>{info.canal}</dd></>}
                  {info.ano && <><dt>Ano</dt><dd>{info.ano}</dd></>}
                  {info.views != null && <><dt>Views</dt><dd>{Number(info.views).toLocaleString("pt-BR")}</dd></>}
                </dl>
              </div>
            )}
            <p className="adm-small">
              {p.frameio_file_name && <>Frame.io: {p.frameio_folder_name ? `${p.frameio_folder_name} / ` : ""}{p.frameio_file_name}<br /></>}
              {p.duration_seconds ? <>Duração: {Number(p.duration_seconds).toFixed(1)} s<br /></> : null}
              {p.video_width && p.video_height ? <>Vídeo de origem: {p.video_width}×{p.video_height} ({p.video_height > p.video_width ? "vertical" : "horizontal"})<br /></> : null}
              {p.clip_mp4_url && <>MP4: <a href={p.clip_mp4_url} target="_blank">abrir</a> · </>}
              {p.clip_webm_url && <>WebM: <a href={p.clip_webm_url} target="_blank">abrir</a> · </>}
              {p.cover_url && <>Fallback: <a href={p.cover_url} target="_blank">abrir</a></>}
            </p>
            {(p.suggested_title || p.suggested_description) && (
              <div className="adm-suggest">
                <span className="cap">Sugestão do Claude (não publicada)</span>
                {p.suggested_title && <p><b>{p.suggested_title}</b></p>}
                {p.suggested_description && <p>{p.suggested_description}</p>}
                <div className="adm-actions">
                  <UseSuggestion title={p.suggested_title} description={p.suggested_description} />
                  {fromFrameio && <form action={regenerateSuggestion}><input type="hidden" name="id" value={id} /><button className="btn ghost">Sugerir outra</button></form>}
                </div>
              </div>
            )}
          </div>
        </details>

        {/* 5 · Informações internas (só leitura; nunca vão para o site) */}
        <details className="ed-block">
          <summary><span>5</span> Informações internas <em>só leitura · não vai para o site</em></summary>
          <div className="ed-body">
            <dl className="ed-dl">
              <dt>Nome original (Notion)</dt><dd>{txt(db_.titulo_original) ?? "— (rode a migration 0009 para guardar)"}</dd>
              <dt>Tipo</dt><dd>{txt(db_.tipo_projeto) ?? "—"}</dd>
              <dt>Status original</dt><dd>{txt(db_.status_origem) ?? "—"}</dd>
              <dt>Início</dt><dd>{dt(db_.data_inicio)}</dd>
              <dt>Término</dt><dd>{dt(db_.data_termino)}</dd>
              <dt>Prazo de entrega</dt><dd>{dt(db_.prazo_entrega)}</dd>
              <dt>Observação</dt><dd>{txt(db_.observacao) ?? "—"}</dd>
            </dl>
            <div className="adm-actions">
              {notion && <a className="btn" href={notion} target="_blank" rel="noopener noreferrer">Abrir no Notion ↗</a>}
              {pasta && <a className="btn" href={pasta} target="_blank" rel="noopener noreferrer">Abrir pasta de arquivos ↗</a>}
              {!notion && !pasta && <small className="mute">Sem links guardados.</small>}
            </div>
            <h3>Registro</h3>
            <ol className="adm-log">
              {((logs ?? []) as JobLog[]).map(l => (
                <li key={l.id} className={`lv-${l.level}`}><time>{new Date(l.created_at).toLocaleString("pt-BR")}</time> <b>{l.step}</b> {l.message}</li>
              ))}
              {!logs?.length && <li>Sem registros.</li>}
            </ol>
          </div>
        </details>
      </div>
    </main>
  );
}
