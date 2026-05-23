import type { BattleOutcome, CarRecord, Track } from "@/lib/domain";
import {
  calculateBrakeScore,
  calculateComfortScore,
  calculateEfficiencyScore,
  calculateHandlingScore,
  calculatePerformanceScore,
  calculatePowerScore,
  calculatePowerToWeightScore,
  calculateSuspensionScore,
  calculateTorqueScore,
  calculateAccelerationScore,
  calculateTopSpeedScore,
} from "@/lib/scoring/basics";

function round(value: number) {
  return Number(value.toFixed(2));
}

function weightedTotal(car: CarRecord, track: Track) {
  const performance = calculatePerformanceScore(car);
  const comfort = calculateComfortScore(car);
  const efficiency = calculateEfficiencyScore(car);
  const handling = calculateHandlingScore(car);
  const brake = calculateBrakeScore(car);
  const suspension = calculateSuspensionScore(car);
  const power = calculatePowerScore(car);
  const torque = calculateTorqueScore(car);
  const acceleration = calculateAccelerationScore(car);
  const topSpeed = calculateTopSpeedScore(car);
  const powerToWeight = calculatePowerToWeightScore(car);

  // The track decides which technical traits matter most in a given battle.
  const total =
    power * track.powerWeight +
    torque * track.torqueWeight +
    acceleration * track.accelerationWeight +
    topSpeed * track.topSpeedWeight +
    powerToWeight * track.powerToWeightWeight +
    comfort * track.comfortWeight +
    handling * track.handlingWeight +
    brake * track.brakeWeight +
    efficiency * track.efficiencyWeight +
    suspension * track.suspensionWeight;

  return {
    total: round(total),
    breakdown: {
      performance: round(performance),
      comfort: round(comfort),
      efficiency: round(efficiency),
      handling: round(handling),
      brake: round(brake),
      suspension: round(suspension),
    },
  };
}

function explainBattle(outcome: BattleOutcome) {
  const { track, carA, carB, carAResult, carBResult, winnerId } = outcome;
  const winner = winnerId === carA.id ? carA : carB;
  const loser = winnerId === carA.id ? carB : carA;
  const winnerResult = winnerId === carA.id ? carAResult : carBResult;
  const loserResult = winnerId === carA.id ? carBResult : carAResult;

  const deltas = [
    { label: "desempenho", winner: winnerResult.breakdown.performance - loserResult.breakdown.performance },
    { label: "conforto", winner: winnerResult.breakdown.comfort - loserResult.breakdown.comfort },
    { label: "eficiencia", winner: winnerResult.breakdown.efficiency - loserResult.breakdown.efficiency },
    { label: "agilidade", winner: winnerResult.breakdown.handling - loserResult.breakdown.handling },
    { label: "freios", winner: winnerResult.breakdown.brake - loserResult.breakdown.brake },
    { label: "suspensao", winner: winnerResult.breakdown.suspension - loserResult.breakdown.suspension },
  ]
    .sort((a, b) => b.winner - a.winner)
    .filter((item) => item.winner > 0);

  const trackFocus = [
    { label: "desempenho", weight: track.powerWeight + track.torqueWeight + track.accelerationWeight + track.topSpeedWeight },
    { label: "equilibrio", weight: track.powerToWeightWeight + track.handlingWeight + track.brakeWeight },
    { label: "conforto", weight: track.comfortWeight + track.suspensionWeight },
    { label: "eficiencia", weight: track.efficiencyWeight },
  ].sort((a, b) => b.weight - a.weight);

  const topDeltas = deltas.slice(0, 2).map((item) => item.label);
  const focus = trackFocus[0]?.label ?? "equilibrio";
  const secondary = trackFocus[1]?.label ? ` e ${trackFocus[1].label}` : "";
  const advantageText = topDeltas.length > 0 ? topDeltas.join(" e ") : "equilibrio geral";

  return `${winner.brand ?? "O vencedor"} ${winner.model ?? "carro"} venceu ${loser.brand ?? "o adversario"} ${loser.model ?? "carro"} em ${track.name} porque levou vantagem em ${advantageText}, em uma pista que valoriza mais ${focus}${secondary}. Isso pesou mais do que os pontos fortes do adversario nas categorias que contam menos aqui.`;
}

export function calculateTrackBattleScore(car: CarRecord, track: Track, carId = car.id) {
  const result = weightedTotal(car, track);
  return {
    carId,
    track,
    total: result.total,
    breakdown: result.breakdown,
  };
}

export function resolveBattleOutcome(carA: CarRecord, carB: CarRecord, track: Track): BattleOutcome {
  const carAResult = calculateTrackBattleScore(carA, track);
  const carBResult = calculateTrackBattleScore(carB, track);

  let winnerId: string | null = null;
  if (carAResult.total > carBResult.total) {
    winnerId = carA.id;
  } else if (carBResult.total > carAResult.total) {
    winnerId = carB.id;
  } else {
    const tieBreakers = [
      (a: typeof carAResult, b: typeof carBResult) => a.breakdown.handling - b.breakdown.handling,
      (a: typeof carAResult, b: typeof carBResult) => a.breakdown.performance - b.breakdown.performance,
      (a: typeof carAResult, b: typeof carBResult) => a.breakdown.brake - b.breakdown.brake,
      (a: typeof carAResult, b: typeof carBResult) => a.breakdown.suspension - b.breakdown.suspension,
    ];

    for (const comparator of tieBreakers) {
      const comparison = comparator(carAResult, carBResult);
      if (comparison !== 0) {
        winnerId = comparison > 0 ? carA.id : carB.id;
        break;
      }
    }

    if (!winnerId) {
      winnerId = carA.id;
    }
  }

  const outcome: BattleOutcome = {
    track,
    carA,
    carB,
    carAResult,
    carBResult,
    winnerId,
    explanation: "",
  };

  outcome.explanation = explainBattle(outcome);
  return outcome;
}
