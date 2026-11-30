import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";

import { CursorLabel } from "@/components/site/cursor-label";
import { PageTransition } from "@/components/site/page-transition";
import { ScrollProgress } from "@/components/site/scroll-progress";
import { SiteHeader } from "@/components/site/site-header";
import { I18nProvider } from "@/lib/i18n";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const SITE = "https://aquilaoliveira.com";
const DESC =
  "Áquila Oliveira — Diretor Audiovisual, Artista Visual e Gestor de Operações Criativas. Salvador, Bahia.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Áquila Oliveira", template: "%s — Áquila Oliveira" },
  description: DESC,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Áquila Oliveira",
    title: "Áquila Oliveira",
    description: DESC,
    images: [{ url: "/images/head.jpg" }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${instrument.variable}`}>
      <body>
        <I18nProvider>
          <PageTransition>
            <ScrollProgress />
            <CursorLabel />
            <SiteHeader />
            {children}
          </PageTransition>
        </I18nProvider>
      </body>
    </html>
  );
}
