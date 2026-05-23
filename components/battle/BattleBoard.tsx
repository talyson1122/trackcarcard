import type { BattleOutcome } from "@/lib/domain";
import { CarCard } from "@/components/cars/CarCard";
import { TrackCard } from "@/components/tracks/TrackCard";
import { ScoreBreakdown } from "@/components/battle/ScoreBreakdown";

interface BattleBoardProps {
  outcome: BattleOutcome;
}

function winnerLabel(outcome: BattleOutcome) {
  if (outcome.winnerId === outcome.carA.id) return outcome.carA;
  if (outcome.winnerId === outcome.carB.id) return outcome.carB;
  return null;
}

export function BattleBoard({ outcome }: BattleBoardProps) {
  const winner = winnerLabel(outcome);
  const loser = winner?.id === outcome.carA.id ? outcome.carB : outcome.carA;

  return (
    <section className="battle-columns">
      <div className="hero">
        <div className="hero-copy">
          <span className="kicker">Batalha sorteada</span>
          <h1 className="page-title">
            {winner ? `${winner.brand ?? "Carro"} venceu` : "Battle pronta"}
          </h1>
          <p className="subtitle">
            {outcome.explanation} A pista de hoje e {outcome.track.name}, entao os pesos tecnicos foram
            aplicados diretamente em cima dos dados das cartas.
          </p>

          <div className="hero-actions">
            <a href="/battle" className="button">
              Sortear outra batalha
            </a>
            <a href="/cars" className="button-secondary">
              Ver carros aprovados
            </a>
          </div>
        </div>

        <div className="hero-panel">
          <TrackCard track={outcome.track} />
          <div className="result-banner">
            <strong>
              Vencedor: {winner ? `${winner.brand ?? ""} ${winner.model ?? ""}`.trim() : "Empate tecnico"}
            </strong>
            <span className="muted">
              Placar final: {outcome.carAResult.total.toFixed(2)} x {outcome.carBResult.total.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      <div className="battle-grid">
        <div className="battle-columns">
          <CarCard car={outcome.carA} emphasis={winner?.id === outcome.carA.id ? "winner" : "loser"} />
          <ScoreBreakdown title="Pontuacao do carro A" score={outcome.carAResult} highlight={winner?.id === outcome.carA.id} />
        </div>

        <div className="battle-columns">
          <CarCard car={outcome.carB} emphasis={winner?.id === outcome.carB.id ? "winner" : "loser"} />
          <ScoreBreakdown
            title="Pontuacao do carro B"
            score={outcome.carBResult}
            accent="teal"
            highlight={winner?.id === outcome.carB.id}
          />
        </div>
      </div>

      <div className="panel winner-card">
        <h2 className="panel-title">Porque venceu</h2>
        <div className="result-banner">
          <strong>{winner ? `${winner.brand ?? "O carro"} ${winner.model ?? ""}`.trim() : "Empate tecnico"}</strong>
          <span className="muted">{outcome.explanation}</span>
        </div>

        <div className="admin-meta">
          <span className="badge badge-accent">Carro A: {outcome.carAResult.total.toFixed(2)}</span>
          <span className="badge badge-teal">Carro B: {outcome.carBResult.total.toFixed(2)}</span>
          {loser ? <span className="badge">Perdedor: {loser.brand ?? loser.model ?? "Carro"}</span> : null}
        </div>
      </div>
    </section>
  );
}
