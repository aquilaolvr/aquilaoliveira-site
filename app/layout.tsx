import type { Metadata, Viewport } from "next";
import Analytics from "@/components/Analytics";
import Effects from "@/components/Effects";
import WebVitals from "@/components/WebVitals";
import { OG_IMAGE, SITE_DESC, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";
import { MEDIA_URL, mediaSrc } from "@/lib/media";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — Diretor Audiovisual`, template: `%s — ${SITE_NAME}` },
  description: SITE_DESC,
  alternates: { canonical: "/" },
  icons: { icon: mediaSrc("/media/images/favicon.png") },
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
    <html lang="pt-BR">
      <head>
        {MEDIA_URL && <link rel="preconnect" href={MEDIA_URL} crossOrigin="anonymous" />}
      </head>
      <body>
        <div id="progress" />
        {children}
        <Effects />
        <Analytics />
        <WebVitals />
      </body>
    </html>
  );
}
