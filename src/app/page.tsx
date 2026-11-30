import { About } from "@/components/site/home/about";
import { Clients } from "@/components/site/home/clients";
import { Closing } from "@/components/site/home/closing";
import { Featured } from "@/components/site/home/featured";
import { Hero } from "@/components/site/home/hero";
import { Manifesto } from "@/components/site/home/manifesto";
import { OnSet } from "@/components/site/home/on-set";
import { SiteFooter } from "@/components/site/site-footer";

export default function Home() {
  return (
    <main>
      <Hero />
      <Manifesto />
      <Featured />
      <OnSet />
      <About />
      <Clients />
      <Closing />
      <SiteFooter />
    </main>
  );
}
