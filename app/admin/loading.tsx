/** Esqueleto enquanto a lista do painel carrega (no mesmo lugar, sem pulos). */
export default function Loading() {
  return (
    <main className="adm" aria-busy="true" aria-label="Carregando">
      <div className="sk sk-line" style={{ width: 160, height: 24, marginBottom: 32 }} />
      <div className="sk sk-line" style={{ width: 220, height: 40 }} />
      <div className="sk" style={{ height: 120, margin: "22px 0 36px" }} />
      <div className="adm-list">{Array.from({ length: 6 }, (_, i) => <div key={i} className="sk sk-item" />)}</div>
    </main>
  );
}
