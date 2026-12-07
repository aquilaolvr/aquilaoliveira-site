import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import Nav from "@/components/v2/Nav";
import Radio from "@/components/v2/Radio";
import { RADIO } from "@/lib/v2";
import "@/app/v2.css";

// Visual da v2: grotesca grande + mono para as legendas.
const sans = Inter_Tight({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--v2-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400"], variable: "--v2-mono", display: "swap" });

/** Moldura das páginas no visual novo (início e trabalhos): barra, rádio e fontes. */
export default function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className={`v2 ${sans.variable} ${mono.variable}`}>
      <Nav />
      {children}
      <Radio youtubePlaylist={RADIO.youtubePlaylist} tracks={RADIO.tracks} />
    </div>
  );
}
