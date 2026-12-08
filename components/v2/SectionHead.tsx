import type { ReactNode } from "react";

/**
 * Cabeçalho padrão de toda seção do site (o "esqueleto" que dá unidade à página). É <div> e não <header>: o globals.css antigo fixa todo <header> no topo.
 * linha fina, número da seção em laranja, nome em mono e, opcional, um aviso à direita; embaixo o título grande.
 */
export default function SectionHead({ n, label, aside, title, id }: {
  n: string; label: string; aside?: ReactNode; title?: ReactNode; id?: string;
}) {
  return (
    <div className="v2-head">
      <div className="v2-eyebrow v2-mono">
        <span><b>{n}</b>{label}</span>
        {aside && <span className="v2-dim">{aside}</span>}
      </div>
      {title && <h2 id={id} className="v2-h2">{title}</h2>}
    </div>
  );
}
