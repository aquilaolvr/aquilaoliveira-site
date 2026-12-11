import { BehanceLogo, InstagramLogo, LinkedinLogo, WhatsappLogo, YoutubeLogo } from "@/components/v2/Icon";
import FootPhotos from "@/components/v2/FootPhotos";
import AbaSobre from "@/components/v2/AbaSobre";

/** Contato + redes: fecha todas as páginas públicas. */
export default function Foot({ imgs }: { imgs: string[] }) {
  return (
    <footer id="contato" className="v2-foot">
      <FootPhotos imgs={imgs} />
      <AbaSobre />
      <p className="v2-mono v2-dim v2-foot-call">Vamos fazer algo juntos?</p>
      <a className="v2-giant v2-mail" href="mailto:contato@aquilaoliveira.com" data-track-nav="redes" data-track-dest="email">contato@aquilaoliveira.com</a>
      <a className="v2-pill v2-pill-acc v2-whats" href="https://wa.me/5571986744015" target="_blank" rel="noopener" data-track-nav="redes" data-track-dest="whatsapp"><WhatsappLogo aria-hidden /> WhatsApp</a>
      <div className="v2-foot-row v2-mono">
        <span>© {new Date().getFullYear()} Áquila Oliveira · Salvador, BA</span>
        <span className="v2-links">
          <a href="https://www.instagram.com/aquilaolvr/" target="_blank" rel="noopener" data-track-nav="redes" data-track-dest="instagram"><InstagramLogo aria-hidden />Instagram</a>
          <a href="https://www.youtube.com/@aquilaolvr" target="_blank" rel="noopener" data-track-nav="redes" data-track-dest="youtube"><YoutubeLogo aria-hidden />YouTube</a>
          <a href="http://behance.net/aquilaolvr" target="_blank" rel="noopener" data-track-nav="redes" data-track-dest="behance"><BehanceLogo aria-hidden />Behance</a>
          <a href="https://www.linkedin.com/in/%C3%A1quila-oliveira-b5578518a/" target="_blank" rel="noopener" data-track-nav="redes" data-track-dest="linkedin"><LinkedinLogo aria-hidden />LinkedIn</a>
        </span>
      </div>
    </footer>
  );
}
