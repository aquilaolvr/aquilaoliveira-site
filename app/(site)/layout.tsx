import Shell from "@/components/v2/Shell";

/** Páginas públicas (início, projetos, sobre e páginas de projeto): todas no visual novo. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
