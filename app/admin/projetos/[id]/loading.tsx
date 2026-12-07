export default function Loading() {
  return (
    <main className="adm" aria-busy="true" aria-label="Carregando">
      <div className="sk sk-line" style={{ width: 160, height: 24, marginBottom: 32 }} />
      <div className="sk sk-line" style={{ width: 320, height: 44 }} />
      <div className="adm-grid">
        <div><div className="sk sk-media" /><div className="sk sk-line" style={{ width: "60%" }} /></div>
        <div>{Array.from({ length: 8 }, (_, i) => <div key={i} className="sk" style={{ height: 44, marginBottom: 14 }} />)}</div>
      </div>
    </main>
  );
}
