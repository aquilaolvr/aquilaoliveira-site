"use client";
import { useId, useState } from "react";

export type OpcaoMarca = { id: string; nome: string };

/** Campo com as opções cadastradas no banco; um nome que não existe vira cadastro novo ao salvar. */
export default function EscolheMarca({ name, label, opcoes, inicial, placeholder, onChange }: {
  name: string; label: string; opcoes: OpcaoMarca[]; inicial: string; placeholder?: string; onChange?: () => void;
}) {
  const lista = useId();
  const [v, setV] = useState(inicial);
  const t = v.trim();
  const existe = !t || opcoes.some(o => o.nome.toLowerCase() === t.toLowerCase());
  return (
    <label className="mc-escolhe">{label}
      <span className="mc-escolhe-campo">
        <input name={name} value={v} list={lista} placeholder={placeholder} autoComplete="off"
          onChange={e => { setV(e.target.value); onChange?.(); }} />
        {t && <button type="button" className="mc-escolhe-x" aria-label={`Limpar ${label}`} onClick={() => { setV(""); onChange?.(); }}>×</button>}
      </span>
      <datalist id={lista}>{opcoes.map(o => <option key={o.id} value={o.nome} />)}</datalist>
      {t && !existe && <small className="mc-escolhe-novo">+ “{t}” será cadastrado ao salvar</small>}
    </label>
  );
}
