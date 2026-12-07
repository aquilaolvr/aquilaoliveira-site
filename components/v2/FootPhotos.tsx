/** Fundo do contato: as mesmas fotos da galeria passando bem devagar, com opacidade baixa. */
export default function FootPhotos({ imgs }: { imgs: string[] }) {
  if (!imgs.length) return null;
  return (
    <div className="v2-foot-bg" aria-hidden>
      <div className="v2-foot-track">
        {[...imgs, ...imgs].map((src, k) => <img key={k} src={src} alt="" loading="lazy" decoding="async" />)}
      </div>
    </div>
  );
}
