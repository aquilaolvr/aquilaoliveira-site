import Image from "next/image";
import { canOptimize } from "@/lib/media";

/** Faixa de fotos passando sozinha (sem clique), em destaque. reverse: anda para o outro lado. */
export default function PhotoBand({ imgs, square = false, reverse = false }: { imgs: string[]; square?: boolean; reverse?: boolean }) {
  if (!imgs.length) return null;
  const w = square ? 340 : 390;
  const h = square ? 340 : 520;
  const sizes = square ? "(max-width: 820px) 240px, 340px" : "(max-width: 820px) 260px, 390px";
  return (
    <div className={`v2-band${square ? " is-square" : ""}${reverse ? " is-reverse" : ""}`} aria-hidden>
      <div className="v2-band-track">
        {[...imgs, ...imgs].map((src, k) => (
          <Image key={k} src={src} alt="" width={w} height={h} sizes={sizes} fetchPriority="low"
            unoptimized={!canOptimize(src)} />
        ))}
      </div>
    </div>
  );
}
