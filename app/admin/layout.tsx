import type { Metadata } from "next";
import { Instrument_Serif, Inter } from "next/font/google";
import "../admin.css";

const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-serif", display: "swap", adjustFontFallback: true });
const sans = Inter({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = { title: "Painel", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className={`adm-root ${serif.variable} ${sans.variable}`}>{children}</div>;
}
