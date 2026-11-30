"use client";

import { useI18n } from "@/lib/i18n";
import { TransitionLink } from "./page-transition";

export function NotFoundView() {
  const { t } = useI18n();
  return (
    <main className="works-top min-h-svh">
      <h1>404</h1>
      <p className="stats cap mute">{t("notFound")}</p>
      <TransitionLink href="/" className="all-link grad-line cap mx-0!">
        {t("home")}
      </TransitionLink>
    </main>
  );
}
