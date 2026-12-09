import LogoWall from "@/components/v2/LogoWall";
import SectionHead from "@/components/v2/SectionHead";
import { getMarcasSite } from "@/lib/marcas";

/** Faixa "Com quem já trabalhei" para as outras páginas: agências e produtoras (coloridas) + logos das marcas. */
export default async function FaixaMarcas({ n = "—" }: { n?: string }) {
  const marcas = await getMarcasSite();
  const logos = (t: string) => marcas.filter(m => m.tipo === t && m.logo).map(m => ({ nome: m.nome, logo_url: m.logo! }));
  const ag = logos("agencia"), mc = logos("marca");
  if (!ag.length && !mc.length) return null;
  return (
    <section className="v2-section v2-faixa-marcas">
      <SectionHead n={n} label="Com quem já trabalhei" aside="Agências, produtoras e marcas" />
      {ag.length > 0 && <LogoWall logos={ag} cor />}
      {mc.length > 0 && <LogoWall logos={mc} />}
    </section>
  );
}
