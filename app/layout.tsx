import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import Analytics from "@/components/Analytics";
import Effects from "@/components/Effects";
import Header from "@/components/Header";
import WebVitals from "@/components/WebVitals";
import { OG_IMAGE, SITE_DESC, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";
import "./admin.css";

// Fontes servidas pelo próprio site (sem pedido ao Google na hora de abrir a página e sem "pulo" de fonte).
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif", display: "swap", adjustFontFallback: true });
const sans = Inter({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Diretor Audiovisual`, template: `%s — ${SITE_NAME}` },
  description: SITE_DESC,
  alternates: { canonical: "/" },
  icons: { icon: "/media/images/favicon.png" },
  openGraph: {
    type: "website", locale: "pt_BR", siteName: SITE_NAME, url: "/",
    title: `${SITE_NAME} — Diretor Audiovisual`, description: SITE_DESC,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: "Áquila Oliveira em set de filmagem" }],
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGE] },
};

export const viewport: Viewport = { themeColor: "#0a0a0a", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <div id="progress" />
        <div id="cursor" className="cap" aria-hidden>Ver projeto</div>
        <Header />
        {children}
        <Effects />
        <Analytics />
        <WebVitals />
      </body>
    </html>
  );
}
