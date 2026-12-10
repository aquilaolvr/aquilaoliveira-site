import Image from "next/image";
import { canOptimize } from "@/lib/media";

/** Fundo do contato: as mesmas fotos da galeria passando bem devagar, com opacidade baixa. */
export default function FootPhotos({ imgs }: { imgs: string[] }) {
  if (!imgs.length) return null;
  return (
    <div className="v2-foot-bg" aria-hidden>
      <div className="v2-foot-track">
        {[...imgs, ...imgs].map((src, k) => (
          <Image key={k} src={src} alt="" width={240} height={320} sizes="240px" fetchPriority="low"
            unoptimized={!canOptimize(src)} />
        ))}
      </div>
    </div>
  );
}
