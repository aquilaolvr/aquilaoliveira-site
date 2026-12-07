/** Faixa de fotos passando sozinha (sem clique), em destaque. reverse: anda para o outro lado. */
export default function PhotoBand({ imgs, square = false, reverse = false }: { imgs: string[]; square?: boolean; reverse?: boolean }) {
  if (!imgs.length) return null;
  return (
    <div className={`v2-band${square ? " is-square" : ""}${reverse ? " is-reverse" : ""}`} aria-hidden>
      <div className="v2-band-track">
        {[...imgs, ...imgs].map((src, k) => <img key={k} src={src} alt="" loading="lazy" decoding="async" />)}
      </div>
    </div>
  );
}
