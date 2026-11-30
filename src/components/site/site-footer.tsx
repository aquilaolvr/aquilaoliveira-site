import { SOCIAL } from "@/data/contato";

export function SiteFooter() {
  return (
    <footer className="site-footer cap mute">
      <span>© {new Date().getFullYear()} Áquila Oliveira · Salvador, BA</span>
      <div className="links">
        {SOCIAL.map((s) => (
          <a key={s.label} href={s.href} target="_blank" rel="noopener">
            {s.label}
          </a>
        ))}
      </div>
    </footer>
  );
}
