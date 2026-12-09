import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import Nav from "@/components/v2/Nav";
import Radio from "@/components/v2/Radio";
import { RADIO } from "@/lib/v2";
import "@/app/v2.css";

// Visual da v2: grotesca grande + mono para as legendas.
const sans = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--v2-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400"], variable: "--v2-mono", display: "swap" });

/** Moldura das páginas no visual novo (início, projetos e sobre): barra, rádio e fontes. */
/** bare: só fontes e estilos, sem barra nem rádio (ex.: mídia kit). */
export default function Shell({ children, bare = false }: { children: React.ReactNode; bare?: boolean }) {
  return (
    <div className={`v2 ${sans.variable} ${mono.variable}`}>
      {!bare && <Nav />}
      {children}
      {!bare && <Radio youtubePlaylist={RADIO.youtubePlaylist} tracks={RADIO.tracks} />}
    </div>
  );
}
