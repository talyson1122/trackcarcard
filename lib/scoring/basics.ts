import { normalizeHigherIsBetter, normalizeLowerIsBetter } from "@/lib/scoring/normalize";
import type { CarRecord } from "@/lib/domain";

const POWER_RANGE = { min: 60, max: 700 };
const TORQUE_RANGE = { min: 8, max: 120 };
const WEIGHT_RANGE = { min: 700, max: 2800 };
const ACCELERATION_RANGE = { min: 2.2, max: 18 };
const SPEED_RANGE = { min: 120, max: 360 };
const CONSUMPTION_RANGE = { min: 3, max: 25 };
const WHEELBASE_RANGE = { min: 2200, max: 3300 };
const DIMENSION_RANGE = { min: 3800, max: 5300 };
const COMPACT_SIZE_RANGE = { min: 1650, max: 2150 };

const suspensionComfortMap: Record<string, number> = {
  "eixo de torcao": 45,
  "semi-independente": 55,
  semiindependente: 55,
  independente: 70,
  multilink: 82,
  "duplo a": 84,
  "double wishbone": 84,
  "double-a": 84,
  "pneumatica": 92,
  adaptativa: 92,
  "hidropneumatica": 98,
};

const bodyComfortMap: Record<string, number> = {
  popular: 55,
  compacto: 60,
  sedan: 72,
  suv: 76,
  picape: 58,
  esportivo: 45,
  luxo: 88,
  supercarro: 35,
  classico: 55,
  eletrico: 73,
  hibrido: 68,
};

const tractionMap: Record<string, number> = {
  dianteira: 65,
  traseira: 75,
  integral: 85,
  awd: 85,
  "4x4": 78,
};

const gearboxMap: Record<string, number> = {
  manual: 70,
  automatizado: 65,
  automatica: 75,
  cvt: 72,
  dsg: 82,
  dupla_embreagem: 82,
  duplaembreagem: 82,
  sequencial: 78,
};

const brakeMap: Record<string, number> = {
  tambor: 35,
  "disco solido": 55,
  "disco ventilado": 70,
  abs: 78,
  "disco ventilado com abs": 80,
  "disco carbonoceramica": 95,
  "carbonoceramica": 95,
};

function normalizeKey(value: string | null | undefined) {
  if (!value) return "";
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function valueFromMap(value: string | null | undefined, map: Record<string, number>, fallback = 50) {
  const normalized = normalizeKey(value);
  if (!normalized) return fallback;

  const entries = Object.entries(map)
    .map(([key, score]) => [normalizeKey(key), score] as const)
    .sort((a, b) => b[0].length - a[0].length);
  for (const [key, score] of entries) {
    if (normalized.includes(key)) {
      return score;
    }
  }

  return fallback;
}

function getPowerToWeightKgPerCv(car: CarRecord) {
  if (Number.isFinite(car.powerToWeightKgPerCv ?? NaN)) {
    return car.powerToWeightKgPerCv;
  }

  if (!car.powerCv || !car.weightKg) return null;
  return car.weightKg / car.powerCv;
}

function getSuspensionScore(car: CarRecord) {
  const front = valueFromMap(car.frontSuspension, suspensionComfortMap, 55);
  const rear = valueFromMap(car.rearSuspension, suspensionComfortMap, 55);

  // Rear suspension is weighted a bit more because it strongly affects ride quality.
  return front * 0.45 + rear * 0.55;
}

function getBodyComfortScore(car: CarRecord) {
  return valueFromMap(car.category ?? null, bodyComfortMap, 62);
}

function getTransmissionScore(car: CarRecord) {
  return valueFromMap(car.gearbox, gearboxMap, 65);
}

function getTractionScore(car: CarRecord) {
  return valueFromMap(car.traction, tractionMap, 65);
}

function getBrakeTypeScore(car: CarRecord) {
  const front = valueFromMap(car.frontBrake, brakeMap, 55);
  const rear = valueFromMap(car.rearBrake, brakeMap, 50);

  // Front brake has more impact because most stopping power is generated there.
  return front * 0.65 + rear * 0.35;
}

export function getSuspensionTypeScore(car: CarRecord) {
  return getSuspensionScore(car);
}

export function getBrakeTypeScorePublic(car: CarRecord) {
  return getBrakeTypeScore(car);
}

export function calculatePerformanceScore(car: CarRecord) {
  const powerScore = normalizeHigherIsBetter(car.powerCv ?? NaN, POWER_RANGE.min, POWER_RANGE.max);
  const torqueScore = normalizeHigherIsBetter(car.torqueKgfm ?? NaN, TORQUE_RANGE.min, TORQUE_RANGE.max);
  const accelerationScore = normalizeLowerIsBetter(
    car.zeroToHundredSeconds ?? NaN,
    ACCELERATION_RANGE.min,
    ACCELERATION_RANGE.max,
  );
  const topSpeedScore = normalizeHigherIsBetter(car.topSpeedKmh ?? NaN, SPEED_RANGE.min, SPEED_RANGE.max);
  const powerToWeightScore = normalizeLowerIsBetter(
    getPowerToWeightKgPerCv(car) ?? NaN,
    2.5,
    18,
  );

  // This formula keeps straight-line performance centered on engine output and weight efficiency.
  return (
    powerScore * 0.25 +
    torqueScore * 0.20 +
    accelerationScore * 0.20 +
    topSpeedScore * 0.15 +
    powerToWeightScore * 0.20
  );
}

export function calculateComfortScore(car: CarRecord) {
  const suspensionScore = getSuspensionScore(car);
  const wheelbaseScore = normalizeHigherIsBetter(car.wheelbaseMm ?? NaN, WHEELBASE_RANGE.min, WHEELBASE_RANGE.max);
  const bodyScore = getBodyComfortScore(car);
  const cityUseScore = normalizeHigherIsBetter(
    car.cityConsumptionKml ?? NaN,
    CONSUMPTION_RANGE.min,
    CONSUMPTION_RANGE.max,
  );

  // Comfort rewards suspension quality, a longer wheelbase and practical day-to-day use.
  return suspensionScore * 0.35 + wheelbaseScore * 0.25 + bodyScore * 0.20 + cityUseScore * 0.20;
}

export function calculateEfficiencyScore(car: CarRecord) {
  const cityConsumptionScore = normalizeHigherIsBetter(
    car.cityConsumptionKml ?? NaN,
    CONSUMPTION_RANGE.min,
    CONSUMPTION_RANGE.max,
  );
  const roadConsumptionScore = normalizeHigherIsBetter(
    car.roadConsumptionKml ?? NaN,
    CONSUMPTION_RANGE.min,
    CONSUMPTION_RANGE.max,
  );

  // Urban efficiency gets slightly more weight because it is where most owners feel the pain.
  return cityConsumptionScore * 0.55 + roadConsumptionScore * 0.45;
}

export function calculateHandlingScore(car: CarRecord) {
  const weightScore = normalizeLowerIsBetter(car.weightKg ?? NaN, WEIGHT_RANGE.min, WEIGHT_RANGE.max);
  const powerToWeightScore = normalizeLowerIsBetter(getPowerToWeightKgPerCv(car) ?? NaN, 2.5, 18);
  const suspensionScore = getSuspensionScore(car);
  const tractionScore = getTractionScore(car);
  const transmissionScore = getTransmissionScore(car);

  const compactnessMetric = Number.isFinite(car.lengthMm ?? NaN) && Number.isFinite(car.widthMm ?? NaN)
    ? ((car.lengthMm ?? 0) + (car.widthMm ?? 0)) / 2
    : NaN;
  const compactSizeScore = normalizeLowerIsBetter(compactnessMetric, COMPACT_SIZE_RANGE.min, COMPACT_SIZE_RANGE.max);

  // Handling mixes mass, package size, drivetrain and the sophistication of the suspension.
  return (
    weightScore * 0.22 +
    powerToWeightScore * 0.18 +
    suspensionScore * 0.25 +
    tractionScore * 0.15 +
    compactSizeScore * 0.10 +
    transmissionScore * 0.10
  );
}

export function calculateBrakeScore(car: CarRecord) {
  const brakeTypeScore = getBrakeTypeScore(car);
  const weightScore = normalizeLowerIsBetter(car.weightKg ?? NaN, WEIGHT_RANGE.min, WEIGHT_RANGE.max);
  const handlingSupportScore = calculateHandlingScore(car);

  // Braking benefits from better hardware, less mass and a stable chassis.
  return brakeTypeScore * 0.6 + weightScore * 0.2 + handlingSupportScore * 0.2;
}

export function calculateSuspensionScore(car: CarRecord) {
  return getSuspensionScore(car);
}

export function calculatePowerToWeightScore(car: CarRecord) {
  return normalizeLowerIsBetter(getPowerToWeightKgPerCv(car) ?? NaN, 2.5, 18);
}

export function calculateAccelerationScore(car: CarRecord) {
  return normalizeLowerIsBetter(car.zeroToHundredSeconds ?? NaN, ACCELERATION_RANGE.min, ACCELERATION_RANGE.max);
}

export function calculateTopSpeedScore(car: CarRecord) {
  return normalizeHigherIsBetter(car.topSpeedKmh ?? NaN, SPEED_RANGE.min, SPEED_RANGE.max);
}

export function calculatePowerScore(car: CarRecord) {
  return normalizeHigherIsBetter(car.powerCv ?? NaN, POWER_RANGE.min, POWER_RANGE.max);
}

export function calculateTorqueScore(car: CarRecord) {
  return normalizeHigherIsBetter(car.torqueKgfm ?? NaN, TORQUE_RANGE.min, TORQUE_RANGE.max);
}

export function calculateWheelbaseScore(car: CarRecord) {
  return normalizeHigherIsBetter(car.wheelbaseMm ?? NaN, WHEELBASE_RANGE.min, WHEELBASE_RANGE.max);
}

export function calculateDimensionalCompactnessScore(car: CarRecord) {
  const compactnessMetric = Number.isFinite(car.lengthMm ?? NaN) && Number.isFinite(car.widthMm ?? NaN)
    ? ((car.lengthMm ?? 0) + (car.widthMm ?? 0)) / 2
    : NaN;
  return normalizeLowerIsBetter(compactnessMetric, DIMENSION_RANGE.min, DIMENSION_RANGE.max);
}
