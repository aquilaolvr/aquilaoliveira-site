import { ArrowLeft, Play } from "./Icon";
import Image from "next/image";
import Link from "next/link";
import { categoriasDe, nomeDe, type Cat } from "@/lib/tags";
import { intercalar, midiasDe } from "@/lib/midias";
import MidiaVideo from "./MidiaVideo";
import { METRICS, SUBS, vimeoId, youtubeId } from "@/lib/content";
import type { Project } from "@/lib/types";
import { fmtViews } from "@/lib/v2";
import { caseDe } from "@/lib/cases";
import CasePortfolio from "./CasePortfolio";
import { canOptimize } from "@/lib/media";
import { HostedVideo } from "@/components/TrackPage";

/** Player embutido (YouTube/Vimeo) ou arquivo de vídeo hospedado. */
export function embedOf(p: Pick<Project, "video_url">) {
  const yt = youtubeId(p.video_url), vm = vimeoId(p.video_url);
  const embed = yt ? `https://www.youtube.com/embed/${yt}?rel=0` : vm ? `https://player.vimeo.com/video/${vm}` : null;
  const hosted = !embed && p.video_url && /\.(mp4|webm|mov)(\?|$)/i.test(p.video_url) ? p.video_url : null;
  return { embed, hosted };
}

/** Corpo da página do projeto: igual na página pública e na prévia do painel. */
export default function ProjectBody({ p, cats = [] }: { p: Project; cats?: Cat[] }) {
  const { embed, hosted } = embedOf(p);
  const clip = p.clip_webm_url || p.clip_mp4_url;
  const views = fmtViews(p.results?.views);
  const midias = midiasDe(p);
  // descrição em parágrafos, intercalada com a galeria de bastidores (fotos e vídeos)
  const blocos = intercalar(p.description || p.role, midias);
  const ficha = p.ficha_tecnica ? (
    <div className="v2-p-ficha">
      <p className="v2-mono v2-dim">Ficha técnica</p>
      {p.ficha_tecnica.split("\n").filter(Boolean).map((l, i) => <p key={i}>{l}</p>)}
    </div>
  ) : null;
  const metrics = METRICS.filter(([k]) => typeof p.results?.[k as keyof typeof p.results] === "number");
  return (
    <>
      <section className="v2-works-head v2-p-head">
        <Link href="/projetos" className="v2-mono v2-dim v2-back v2-ico"><ArrowLeft aria-hidden />Projetos</Link>
        <p className="v2-mono"><span className="v2-acc">{p.number}</span> · {categoriasDe(p, cats).categoria.map(s => nomeDe(cats, s)).join(" · ")}</p>
        <h1 className="v2-p-title">{p.title}</h1>
      </section>

      <section className="v2-p-hero">
        {(embed || hosted) ? (
          // o próprio vídeo já entra no topo (começa sem som; o player tem o botão de som)
          <div className="v2-embed v2-p-player">
            {embed && <iframe src={`${embed}${embed.includes("?") ? "&" : "?"}autoplay=1&mute=1&muted=1&playsinline=1`} title={p.title ?? ""}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen />}
            {hosted && <HostedVideo slug={p.slug} src={hosted} poster={p.cover_url ?? undefined} />}
          </div>
        ) : (
        <div className="v2-media">
          {p.cover_url && (
            <Image src={p.cover_url} alt={clip ? "" : (p.title ?? "")} fill preload sizes="100vw" quality={85}
              unoptimized={!canOptimize(p.cover_url)} />
          )}
          {clip && (
            <video muted loop playsInline autoPlay preload="metadata">
              {p.clip_mp4_url && <source src={p.clip_mp4_url} type="video/mp4" />}
              {p.clip_webm_url && <source src={p.clip_webm_url} type="video/webm" />}
            </video>
          )}
          {views && <span className="v2-views v2-mono v2-ico"><Play weight="fill" aria-hidden />{views} views</span>}
        </div>
        )}
        {(embed || hosted) && views && <p className="v2-views-line v2-mono v2-dim v2-ico"><Play weight="fill" aria-hidden />{views} views</p>}
      </section>

      <section className="v2-ficha">
        <div><span className="v2-mono v2-dim">Cliente</span><p>{p.client || "—"}</p></div>
        <div><span className="v2-mono v2-dim">Grupo</span><p>{p.subgroup ? SUBS[p.subgroup] : "—"}</p></div>
        <div><span className="v2-mono v2-dim">Função</span><p>{p.role || "—"}</p></div>
        <div><span className="v2-mono v2-dim">Ano</span><p>{p.year || "—"}</p></div>
      </section>

      <section className="v2-p-body">
        {blocos.length === 0 && <p className="v2-p-desc">{p.role}</p>}
        {blocos.map((b, i) => (
          b.tipo === "texto"
            ? <div key={i}>
                <p className={i === 0 ? "v2-p-desc" : "v2-p-par"}>{b.texto}</p>
                {i === 0 && ficha}
              </div>
            : <div key={i} className={`v2-galeria v2-gal-${Math.min(b.midias.length, 3)}`}>
                {b.midias.map((m, j) => m.tipo === "video"
                  ? <MidiaVideo key={m.url} src={m.url} poster={m.poster} legenda={m.legenda} slug={p.slug} />
                  : <figure key={m.url} className="v2-gal-item">
                      <Image src={m.url} alt={m.legenda || `${p.title} — bastidores`} width={1280} height={1600}
                        sizes={b.midias.length === 1 ? "100vw" : "(max-width: 820px) 100vw, 50vw"} quality={85}
                        unoptimized={!canOptimize(m.url)} />
                      {m.legenda && <figcaption className="v2-mono v2-dim">{m.legenda}</figcaption>}
                    </figure>)}
              </div>
        ))}
        {(blocos.length === 0 || blocos[0].tipo !== "texto") && ficha}
        {!embed && !hosted && midias.length === 0 && <p className="v2-mono v2-dim">Vídeo e imagens em breve.</p>}
      </section>

      {caseDe(p.slug) && <CasePortfolio c={caseDe(p.slug)!} titulo={p.title ?? ""} slug={p.slug} />}

      {metrics.length > 0 && (
        <section className="v2-section v2-numbers" aria-label="Resultados">
          <p className="v2-mono v2-dim">Resultados</p>
          <div className="v2-num-grid">
            {metrics.map(([k, label]) => {
              const v = p.results[k as keyof typeof p.results] as number;
              return <div key={k} className="v2-num"><strong data-count={v}>{v.toLocaleString("pt-BR")}</strong><span className="v2-mono v2-dim">{label}</span></div>;
            })}
          </div>
          {p.results.fonte && <p className="v2-mono v2-dim">Fonte: {p.results.fonte}</p>}
        </section>
      )}
    </>
  );
}
