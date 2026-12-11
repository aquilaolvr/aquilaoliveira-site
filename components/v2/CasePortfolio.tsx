import type { Case, CaseVideo } from "@/lib/cases";
import { youtubeId, vimeoId } from "@/lib/content";
import CaseVideoCard from "./CaseVideoCard";

function videoInfo(v: CaseVideo) {
  const yt = youtubeId(v.url), vm = vimeoId(v.url);
  if (yt) return { embed: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`, thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` };
  if (vm) return { embed: `https://player.vimeo.com/video/${vm}?autoplay=1`, thumb: null };
  return null;
}

function Videos({ videos, slug }: { videos: CaseVideo[]; slug?: string }) {
  return (
    <div className="v2-case-videos">
      {videos.map(v => { const i = videoInfo(v); return i && <CaseVideoCard key={v.url} titulo={v.titulo} embed={i.embed} thumb={i.thumb} slug={slug} />; })}
    </div>
  );
}

/** "Portfólio do case": volume de informação para os projetos grandes (o que fiz, números, vídeos por edição). */
export default function CasePortfolio({ c, titulo, slug }: { c: Case; titulo: string; slug?: string }) {
  return (
    <section className="v2-section v2-case" aria-label={`Portfólio do case ${titulo}`}>
      <div className="v2-eyebrow v2-mono"><span><b>●</b>Portfólio do case</span>{c.periodo && <span className="v2-dim">{c.periodo}</span>}</div>
      <div className="v2-case-intro">
        <p className="v2-case-resumo">{c.resumo}</p>
        <dl className="v2-case-meta v2-mono">
          {c.agencia && <><dt className="v2-dim">Agência</dt><dd>{c.agencia}</dd></>}
          {c.produtora && <><dt className="v2-dim">Produtora</dt><dd>{c.produtora}</dd></>}
          {c.funcao && <><dt className="v2-dim">Função</dt><dd>{c.funcao}</dd></>}
          {c.periodo && <><dt className="v2-dim">Edições</dt><dd>{c.periodo}</dd></>}
        </dl>
      </div>

      {c.numeros.length > 0 && (
        <div className="v2-case-nums">
          {c.numeros.map(n => <div key={n.rotulo}><strong>{n.valor}</strong><span className="v2-mono v2-dim">{n.rotulo}</span></div>)}
        </div>
      )}

      <p className="v2-mono v2-dim v2-case-sub">O que eu fiz</p>
      <ol className="v2-case-entregas">
        {c.entregas.map((e, k) => (
          <li key={e.titulo}><span className="v2-mono v2-acc">{String(k + 1).padStart(2, "0")}</span><div><h3>{e.titulo}</h3><p>{e.texto}</p></div></li>
        ))}
      </ol>

      {c.exemplos && c.exemplos.videos.length > 0 && (
        <>
          <p className="v2-mono v2-dim v2-case-sub">{c.exemplos.titulo}</p>
          <Videos videos={c.exemplos.videos} slug={slug} />
        </>
      )}

      {c.edicoes.map(ed => (
        <div key={ed.ano} className="v2-case-edicao">
          <div className="v2-case-ano"><span className="v2-mono v2-dim">Edição</span><strong>{ed.ano}</strong></div>
          <div>
            {ed.texto && <p>{ed.texto}</p>}
            {ed.videos.length > 0 ? <Videos videos={ed.videos} slug={slug} />
              : <div className="v2-case-breve v2-mono v2-dim">Vídeos desta edição em breve</div>}
          </div>
        </div>
      ))}
    </section>
  );
}
