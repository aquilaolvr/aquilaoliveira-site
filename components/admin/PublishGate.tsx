"use client";
import { useEffect, useState } from "react";
import { missingForPublish } from "@/lib/page-fields";
import SubmitButton from "./SubmitButton";

/**
 * Botão "Publicar" com a lista do que falta (título, capa, link final).
 * Acompanha o que está sendo digitado no formulário; a capa vem do banco.
 */
export default function PublishGate({ coverUrl, blocked }: { coverUrl: string | null; blocked?: boolean }) {
  const [vals, setVals] = useState({ title: "", video_url: "" });
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>("form.adm-form");
    if (!form) return;
    const read = () => setVals({
      title: form.querySelector<HTMLInputElement>('input[name="title"]')?.value ?? "",
      video_url: form.querySelector<HTMLInputElement>('input[name="video_url"]')?.value ?? "",
    });
    read();
    form.addEventListener("input", read);
    return () => form.removeEventListener("input", read);
  }, []);

  const falta = missingForPublish({ ...vals, cover_url: coverUrl });
  return (
    <div className="pub-gate">
      {falta.length > 0
        ? <div className="op-warn"><b>Para publicar falta:</b><ul>{falta.map(f => <li key={f}>{f}</li>)}</ul></div>
        : <small className="adm-ok">Tudo certo para publicar.</small>}
      <SubmitButton className="btn primary" name="intent" value="publish" disabled={blocked || falta.length > 0} pendingText="Publicando…">Publicar no site</SubmitButton>
    </div>
  );
}
