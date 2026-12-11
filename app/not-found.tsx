import Link from "next/link";
import Shell from "@/components/v2/Shell";
import { TrackNotFound } from "@/components/TrackPage";

export default function NotFound() {
  return (
    <Shell>
      <TrackNotFound />
      <main className="v2-page">
        <section className="v2-works-head">
          <h1 className="v2-giant">404</h1>
          <p className="v2-mono v2-dim">Essa página não existe (ou o projeto saiu do ar).</p>
          <div><Link href="/projetos" className="v2-pill">Ver os projetos →</Link></div>
        </section>
      </main>
    </Shell>
  );
}
