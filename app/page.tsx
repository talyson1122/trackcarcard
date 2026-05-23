import Link from "next/link";
import { countApprovedCars } from "@/lib/repositories/cars";
import { listTracks } from "@/lib/repositories/tracks";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [approvedCars, tracks] = await Promise.all([countApprovedCars(), listTracks()]);

  return (
    <section className="hero">
      <div className="hero-copy">
        <span className="kicker">TrackCard MVP</span>
        <h1 className="page-title">Batalhas tecnicas entre carros, cartas e pistas famosas.</h1>
        <p className="subtitle">
          O TrackCard compara carros por especificacoes reais, aplica pesos diferentes em cada pista e mostra
          uma explicacao clara para cada vitoria. O importador foi desenhado para trabalhar com URLs
          controladas do Carros na Web, sem scraping agressivo.
        </p>

        <div className="hero-actions">
          <Link href="/battle" className="button">
            Nova batalha
          </Link>
          <Link href="/cars" className="button-secondary">
            Ver carros
          </Link>
          <Link href="/admin/import" className="button-ghost">
            Importar fichas
          </Link>
        </div>
      </div>

      <aside className="hero-panel">
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Carros aprovados</span>
            <div className="stat-value">{approvedCars}</div>
          </div>
          <div className="stat-card">
            <span className="stat-label">Pistas no seed</span>
            <div className="stat-value">{tracks.length}</div>
          </div>
        </div>

        <div className="panel">
          <h2 className="panel-title">Fluxo do jogo</h2>
          <div className="admin-list">
            <div className="log-row info">
              <strong>1. Importar</strong>
              <span className="muted small">Cole URLs do Carros na Web e armazene o HTML bruto em cars_raw.</span>
            </div>
            <div className="log-row info">
              <strong>2. Revisar</strong>
              <span className="muted small">Ajuste os dados normalizados antes de liberar o carro.</span>
            </div>
            <div className="log-row info">
              <strong>3. Batalhar</strong>
              <span className="muted small">Compare dois carros aprovados em uma pista famosa.</span>
            </div>
          </div>
        </div>
      </aside>
    </section>
  );
}
