import Shell from "@/components/v2/Shell";

/** Páginas públicas (início, trabalhos, sobre e projetos): todas no visual novo. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
