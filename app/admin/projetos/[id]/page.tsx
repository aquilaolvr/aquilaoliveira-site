import Link from "next/link";
import { notFound } from "next/navigation";
import Thumb from "@/components/Thumb";
import { requireAdmin } from "@/lib/admin";
import { CATS, METRICS, SUBS } from "@/lib/content";
import { serviceClient } from "@/lib/supabase/server";
import type { JobLog, Project } from "@/lib/types";
import AdminBar from "@/components/admin/AdminBar";
import AutoRefresh from "@/components/admin/AutoRefresh";
import FichaEditor from "@/components/admin/FichaEditor";
import LinkField from "@/components/admin/LinkField";
import PublishGate from "@/components/admin/PublishGate";
import StillsEditor from "@/components/admin/StillsEditor";
import SubmitButton from "@/components/admin/SubmitButton";
import { regenerateSuggestion, regenerateThumb, retryIngest, saveProject, thumbFromLink } from "../../actions";
import UseSuggestion from "./UseSuggestion";

export const dynamic = "force-dynamic";

const OK: Record<string, string> = {
  save: "Salvo.", publish: "Publicado — aparece no site em até 1 minuto.", unpublish: "Voltou para rascunho.",
  thumb: "Nova thumb pedida — sai em alguns minutos.", ingest: "Nova tentativa na fila.", suggest: "Nova sugestão pedida.",
  link: "Baixando o vídeo e gerando a thumb automaticamente — leva alguns minutos.",
  auto: "Salvo. Como o projeto ganhou um link de vídeo e não tinha thumb, a thumb automática já foi pedida.",
  ocupado: "Já existe uma thumb sendo gerada para este projeto. Espere terminar.",
};

export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; erro?: string }> }) {
  const { email } = await requireAdmin();
  const { id } = await params; const { ok, erro } = await searchParams;
  const db = serviceClient();
  // as três consultas saem juntas (em paralelo), não uma esperando a outra
  const [{ data }, { data: logs }, { data: jobs }] = await Promise.all([
    db.from("projects").select("*").eq("id", id).maybeSingle(),
    db.from("job_logs").select("id, level, step, message, created_at").eq("project_id", id).order("id", { ascending: false }).limit(40),
    db.from("jobs").select("id, kind, status, error").eq("project_id", id).in("status", ["pendente", "rodando"]),
  ]);
  if (!data) notFound();
  const p = data as Project;
  const fromFrameio = !!p.frameio_file_id;
  const hasSource = fromFrameio || !!(p.thumb_source_url || p.video_url);
  const busy = p.status === "processando" || (jobs?.length ?? 0) > 0;
  const info = p.link_info || {};
  const r = p.results || {};

  return (
    <main className="adm">
      <AdminBar email={email} />
      <p><Link href="/admin" className="cap">← Projetos</Link></p>
      <div className="adm-top">
        <h1>{p.title || p.suggested_title || p.frameio_file_name || "Sem título"}</h1>
        <span className={`badge b-${p.status}`}>{p.status}</span>
      </div>
      {ok && OK[ok] && <p className="adm-ok">{OK[ok]}</p>}
      {p.status === "falhou" && <p className="adm-err"><b>Falhou:</b> {p.error}</p>}
      {erro === "link" && <p className="adm-err">Link inválido — use um endereço completo começando com https://</p>}
      {busy && <AutoRefresh />}

      <div className="adm-grid">
        <div>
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
              <small className="mute">Baixa o vídeo, sorteia 5 trechos de 1 s e monta a thumb de 5 s. A capa escolhida à mão é mantida.</small>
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

          <h3>Registro</h3>
          <ol className="adm-log">
            {((logs ?? []) as JobLog[]).map(l => (
              <li key={l.id} className={`lv-${l.level}`}><time>{new Date(l.created_at).toLocaleString("pt-BR")}</time> <b>{l.step}</b> {l.message}</li>
            ))}
            {!logs?.length && <li>Sem registros.</li>}
          </ol>
        </div>

        <form action={saveProject} className="adm-form">
          <input type="hidden" name="id" value={id} />
          <label>Título<input name="title" defaultValue={p.title ?? ""} placeholder={p.suggested_title ?? ""} /></label>
          <label>Endereço (slug)<input name="slug" defaultValue={p.slug ?? ""} placeholder="gerado a partir do título" /></label>
          <div className="row2">
            <label>Nº do portfólio<input name="number" defaultValue={p.number ?? ""} placeholder="03.12" /></label>
            <label>Ano / período<input name="year" defaultValue={p.year ?? ""} /></label>
          </div>
          <label>Cliente<input name="client" defaultValue={p.client ?? ""} /></label>
          <div className="row2">
            <label>Frente
              <select name="category" defaultValue={p.category ?? ""}>
                <option value="">—</option>
                {Object.entries(CATS).filter(([k]) => k !== "todos").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Grupo
              <select name="subgroup" defaultValue={p.subgroup ?? ""}>
                <option value="">—</option>
                {Object.entries(SUBS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>
          <label>Função<input name="role" defaultValue={p.role ?? ""} placeholder="Direção, montagem…" /></label>
          <label>Descrição curta (abre a página e vai no Google)<textarea name="description" rows={3} defaultValue={p.description ?? ""} placeholder={p.suggested_description ?? ""} /></label>

          <fieldset className="adm-pagina">
            <legend>Página do projeto</legend>
            <label>Texto (parágrafos simples — deixe uma linha em branco entre um e outro)
              <textarea name="page_text" rows={8} defaultValue={p.page_text ?? ""} placeholder={"Primeiro parágrafo…\n\nSegundo parágrafo…"} />
            </label>
            <div className="adm-sub">
              <span className="cap">Vídeo final</span>
              <LinkField name="video_url" defaultValue={p.video_url ?? ""} preview={false} placeholder="Link final do YouTube/Vimeo/.mp4 que toca na página" />
            </div>
            <div className="adm-sub">
              <span className="cap">Fotos (stills) — a ordem daqui é a da página</span>
              <StillsEditor initial={p.stills || []} />
            </div>
            <div className="adm-sub">
              <span className="cap">Ficha técnica</span>
              <FichaEditor initial={p.ficha || []} />
            </div>
            <div className="adm-actions">
              <Link className="btn ghost" href={`/admin/projetos/${id}/previa`} target="_blank">Pré-visualizar ↗</Link>
              <small className="mute">Mostra o que está salvo — clique em Salvar antes para ver as mudanças.</small>
            </div>
          </fieldset>
          <div className="row2">
            <label>Ordem<input name="sort_order" type="number" defaultValue={p.sort_order ?? ""} /></label>
            <label className="check"><input type="checkbox" name="featured" defaultChecked={p.featured} /> Destaque na Home</label>
          </div>
          <fieldset>
            <legend>Resultados (opcional)</legend>
            <div className="row4">
              {METRICS.map(([k, label]) => <label key={k}>{label}<input name={`r_${k}`} type="number" min={0} defaultValue={(r as Record<string, number>)[k] ?? ""} /></label>)}
            </div>
            <label>Fonte<input name="r_fonte" defaultValue={r.fonte ?? ""} placeholder="YouTube, Instagram do cliente…" /></label>
          </fieldset>
          <div className="adm-actions">
            <SubmitButton name="intent" value="save" pendingText="Salvando…">Salvar</SubmitButton>
            {p.status === "publicado"
              ? <SubmitButton className="btn ghost" name="intent" value="unpublish">Despublicar</SubmitButton>
              : <PublishGate coverUrl={p.cover_url} blocked={p.status === "processando" || p.status === "falhou"} />}
            {p.status === "publicado" && p.slug && <Link className="btn ghost" href={`/projeto/${p.slug}`} target="_blank">Ver no site ↗</Link>}
          </div>
        </form>
      </div>
    </main>
  );
}
