"use client";

import { EMAIL, WHATSAPP } from "@/data/contato";
import { useI18n } from "@/lib/i18n";
import { Reveal } from "../reveal";

export function Closing() {
  const { t } = useI18n();
  return (
    <section className="closing" id="contato">
      <Reveal as="h2">
        {t("closingA")} <em>{t("closingB")}</em>
      </Reveal>
      <div>
        <Reveal as="a" className="mail" href={`mailto:${EMAIL}`}>
          {EMAIL}
        </Reveal>
      </div>
      <div>
        <Reveal as="a" className="whats cap" href={`https://wa.me/${WHATSAPP.numero}`} target="_blank" rel="noopener">
          {t("whats")} · {WHATSAPP.exibicao}
        </Reveal>
      </div>
    </section>
  );
}
