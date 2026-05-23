import { describe, expect, it } from "vitest";
import type { CarRecord } from "../lib/domain";
import { trackSeedData } from "../lib/tracks/trackSeed";
import {
  calculateComfortScore,
  calculateEfficiencyScore,
  calculatePerformanceScore,
  calculateHandlingScore,
  calculateBrakeScore,
} from "../lib/scoring/basics";
import { normalizeHigherIsBetter, normalizeLowerIsBetter } from "../lib/scoring/normalize";
import { calculateTrackBattleScore } from "../lib/scoring/battle";
import { parseNumberWithUnit } from "../lib/cars/normalizer";
import { resolveBattleOutcome } from "../lib/scoring/battle";

function makeCar(overrides: Partial<CarRecord>): CarRecord {
  return {
    id: overrides.id ?? "car",
    rawId: null,
    sourceName: "Test",
    sourceUrl: "test://car",
    brand: "Test",
    model: "Car",
    version: "Base",
    year: 2024,
    category: "sedan",
    rarity: "comum",
    fuel: "Gasolina",
    powerCv: 100,
    torqueKgfm: 15,
    weightKg: 1200,
    powerToWeightKgPerCv: 12,
    zeroToHundredSeconds: 10,
    topSpeedKmh: 180,
    cityConsumptionKml: 10,
    roadConsumptionKml: 12,
    traction: "dianteira",
    gearbox: "manual",
    frontSuspension: "independente",
    rearSuspension: "eixo de torcao",
    frontBrake: "disco ventilado",
    rearBrake: "tambor",
    lengthMm: 4500,
    widthMm: 1750,
    heightMm: 1450,
    wheelbaseMm: 2600,
    reviewStatus: "approved",
    notes: null,
    ...overrides,
  };
}

describe("score normalization", () => {
  it("normalizes larger values as better", () => {
    expect(normalizeHigherIsBetter(200, 100, 300)).toBeCloseTo(50);
  });

  it("normalizes smaller values as better", () => {
    expect(normalizeLowerIsBetter(5, 2, 10)).toBeCloseTo(62.5);
  });

  it("parses numbers with mixed separators", () => {
    expect(parseNumberWithUnit("1.250,5 kg")).toBeCloseTo(1250.5);
  });
});

describe("car scoring", () => {
  it("rewards stronger power and performance", () => {
    const slowCar = makeCar({ powerCv: 90, zeroToHundredSeconds: 13, topSpeedKmh: 160 });
    const fastCar = makeCar({ powerCv: 300, zeroToHundredSeconds: 4.5, topSpeedKmh: 260, weightKg: 1500, powerToWeightKgPerCv: 5 });

    expect(calculatePerformanceScore(fastCar)).toBeGreaterThan(calculatePerformanceScore(slowCar));
  });

  it("rewards comfort when suspension is more advanced", () => {
    const roughCar = makeCar({
      rearSuspension: "eixo de torcao",
      frontSuspension: "eixo de torcao",
      category: "popular",
    });
    const plushCar = makeCar({
      rearSuspension: "hidropneumatica",
      frontSuspension: "multilink",
      category: "luxo",
      wheelbaseMm: 3000,
      cityConsumptionKml: 15,
    });

    expect(calculateComfortScore(plushCar)).toBeGreaterThan(calculateComfortScore(roughCar));
  });

  it("keeps efficiency tied to better consumption", () => {
    const thirsty = makeCar({ cityConsumptionKml: 7, roadConsumptionKml: 9 });
    const frugal = makeCar({ cityConsumptionKml: 17, roadConsumptionKml: 15 });

    expect(calculateEfficiencyScore(frugal)).toBeGreaterThan(calculateEfficiencyScore(thirsty));
  });

  it("rewards brake hardware and stable chassis", () => {
    const basic = makeCar({ frontBrake: "tambor", rearBrake: "tambor", weightKg: 1400 });
    const better = makeCar({ frontBrake: "disco ventilado", rearBrake: "disco solido", weightKg: 1150 });

    expect(calculateBrakeScore(better)).toBeGreaterThan(calculateBrakeScore(basic));
    expect(calculateHandlingScore(better)).toBeGreaterThan(calculateHandlingScore(basic));
  });

  it("favors performance on Nurburgring and comfort on bad roads", () => {
    const fastCar = makeCar({
      powerCv: 350,
      torqueKgfm: 50,
      zeroToHundredSeconds: 4.5,
      topSpeedKmh: 280,
      weightKg: 1500,
      powerToWeightKgPerCv: 4.3,
      rearSuspension: "eixo de torcao",
      frontSuspension: "independente",
      frontBrake: "disco ventilado",
      rearBrake: "disco ventilado",
      traction: "traseira",
      gearbox: "manual",
      category: "esportivo",
      wheelbaseMm: 2400,
    });
    const softCar = makeCar({
      powerCv: 130,
      torqueKgfm: 20,
      zeroToHundredSeconds: 10,
      topSpeedKmh: 180,
      weightKg: 1750,
      powerToWeightKgPerCv: 13.5,
      rearSuspension: "hidropneumatica",
      frontSuspension: "hidropneumatica",
      frontBrake: "disco ventilado",
      rearBrake: "disco ventilado",
      traction: "dianteira",
      gearbox: "automatica",
      category: "luxo",
      wheelbaseMm: 3200,
      cityConsumptionKml: 18,
      roadConsumptionKml: 17,
    });

    const nurburgring = trackSeedData.find((track) => track.name === "Nurburgring");
    const badRoad = trackSeedData.find((track) => track.name === "Estrada ruim brasileira");
    expect(nurburgring).toBeTruthy();
    expect(badRoad).toBeTruthy();

    const fastOnRing = calculateTrackBattleScore(fastCar, nurburgring!);
    const softOnRing = calculateTrackBattleScore(softCar, nurburgring!);
    const fastOnBadRoad = calculateTrackBattleScore(fastCar, badRoad!);
    const softOnBadRoad = calculateTrackBattleScore(softCar, badRoad!);

    expect(fastOnRing.total).toBeGreaterThan(softOnRing.total);
    expect(softOnBadRoad.total).toBeGreaterThan(fastOnBadRoad.total);
  });

  it("produces a winner for a battle outcome", () => {
    const track = trackSeedData.find((entry) => entry.name === "Monaco");
    expect(track).toBeTruthy();

    const carA = makeCar({
      id: "a",
      powerCv: 200,
      torqueKgfm: 30,
      zeroToHundredSeconds: 7.5,
      topSpeedKmh: 240,
      rearSuspension: "multilink",
      frontSuspension: "multilink",
      traction: "traseira",
      gearbox: "dupla_embreagem",
      category: "esportivo",
    });
    const carB = makeCar({
      id: "b",
      powerCv: 150,
      torqueKgfm: 22,
      zeroToHundredSeconds: 8.4,
      topSpeedKmh: 210,
      rearSuspension: "eixo de torcao",
      frontSuspension: "independente",
      traction: "dianteira",
      gearbox: "manual",
      category: "sedan",
    });

    const outcome = resolveBattleOutcome(carA, carB, track!);
    expect(outcome.winnerId).toBeTruthy();
    expect(outcome.explanation.length).toBeGreaterThan(20);
  });
});
