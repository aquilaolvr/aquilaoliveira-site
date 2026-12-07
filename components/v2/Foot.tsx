import FootPhotos from "@/components/v2/FootPhotos";

/** Contato + redes: fecha todas as páginas públicas. */
export default function Foot({ imgs }: { imgs: string[] }) {
  return (
    <footer id="contato" className="v2-foot">
      <FootPhotos imgs={imgs} />
      <p className="v2-mono v2-dim">Vamos fazer algo juntos?</p>
      <a className="v2-giant v2-mail" href="mailto:contato@aquilaoliveira.com">contato@aquilaoliveira.com</a>
      <a className="v2-pill v2-whats" href="https://wa.me/5571986744015" target="_blank" rel="noopener">WhatsApp · +55 71 98674-4015</a>
      <div className="v2-foot-row v2-mono">
        <span>© {new Date().getFullYear()} Áquila Oliveira · Salvador, BA</span>
        <span className="v2-links">
          <a href="https://www.instagram.com/aquilaolvr/" target="_blank" rel="noopener">Instagram</a>
          <a href="https://www.youtube.com/@aquilaolvr" target="_blank" rel="noopener">YouTube</a>
          <a href="http://behance.net/aquilaolvr" target="_blank" rel="noopener">Behance</a>
          <a href="https://www.linkedin.com/in/%C3%A1quila-oliveira-b5578518a/" target="_blank" rel="noopener">LinkedIn</a>
        </span>
      </div>
    </footer>
  );
}
