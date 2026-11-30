import type { Metadata } from "next";

import { SiteFooter } from "@/components/site/site-footer";
import { WorksGrid } from "@/components/site/works-grid";

export const metadata: Metadata = {
  title: "Trabalhos",
  description: "Portfólio 2014 — 2026: televisão, videoclipes, eventos, publicidade e comunicação política.",
};

export default function Trabalhos() {
  return (
    <main>
      <WorksGrid />
      <SiteFooter />
    </main>
  );
}
