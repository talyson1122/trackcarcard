import { db } from "@/lib/db";
import type { CarClass, CarRecord, ReviewStatus } from "@/lib/domain";
import type { CarRarity } from "@prisma/client";

type RawCarRow = {
  id: string;
  rawId: string | null;
  sourceName: string;
  sourceUrl: string;
  brand: string | null;
  model: string | null;
  version: string | null;
  year: number | null;
  category: CarClass | null;
  rarity: string;
  fuel: string | null;
  powerCv: number | null;
  torqueKgfm: number | null;
  weightKg: number | null;
  powerToWeightKgPerCv: number | null;
  zeroToHundredSeconds: number | null;
  topSpeedKmh: number | null;
  cityConsumptionKml: number | null;
  roadConsumptionKml: number | null;
  traction: string | null;
  gearbox: string | null;
  frontSuspension: string | null;
  rearSuspension: string | null;
  frontBrake: string | null;
  rearBrake: string | null;
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  wheelbaseMm: number | null;
  reviewStatus: ReviewStatus;
  notes: string | null;
};

function mapCar(row: RawCarRow): CarRecord {
  return {
    id: row.id,
    rawId: row.rawId,
    sourceName: row.sourceName,
    sourceUrl: row.sourceUrl,
    brand: row.brand,
    model: row.model,
    version: row.version,
    year: row.year,
    category: row.category,
    rarity: row.rarity,
    fuel: row.fuel,
    powerCv: row.powerCv,
    torqueKgfm: row.torqueKgfm,
    weightKg: row.weightKg,
    powerToWeightKgPerCv: row.powerToWeightKgPerCv,
    zeroToHundredSeconds: row.zeroToHundredSeconds,
    topSpeedKmh: row.topSpeedKmh,
    cityConsumptionKml: row.cityConsumptionKml,
    roadConsumptionKml: row.roadConsumptionKml,
    traction: row.traction,
    gearbox: row.gearbox,
    frontSuspension: row.frontSuspension,
    rearSuspension: row.rearSuspension,
    frontBrake: row.frontBrake,
    rearBrake: row.rearBrake,
    lengthMm: row.lengthMm,
    widthMm: row.widthMm,
    heightMm: row.heightMm,
    wheelbaseMm: row.wheelbaseMm,
    reviewStatus: row.reviewStatus,
    notes: row.notes,
  };
}

export interface ReviewCarUpdate {
  brand?: string | null;
  model?: string | null;
  version?: string | null;
  year?: number | null;
  category?: CarClass | null;
  rarity?: string;
  fuel?: string | null;
  powerCv?: number | null;
  torqueKgfm?: number | null;
  weightKg?: number | null;
  powerToWeightKgPerCv?: number | null;
  zeroToHundredSeconds?: number | null;
  topSpeedKmh?: number | null;
  cityConsumptionKml?: number | null;
  roadConsumptionKml?: number | null;
  traction?: string | null;
  gearbox?: string | null;
  frontSuspension?: string | null;
  rearSuspension?: string | null;
  frontBrake?: string | null;
  rearBrake?: string | null;
  lengthMm?: number | null;
  widthMm?: number | null;
  heightMm?: number | null;
  wheelbaseMm?: number | null;
  reviewStatus?: ReviewStatus;
  notes?: string | null;
}

function recalculatePowerToWeight(powerCv?: number | null, weightKg?: number | null, existing?: number | null) {
  if (powerCv === null || weightKg === null) {
    return null;
  }

  if (Number.isFinite(powerCv ?? NaN) && Number.isFinite(weightKg ?? NaN) && (powerCv ?? 0) > 0) {
    return Number((((weightKg ?? 0) / (powerCv ?? 1)) as number).toFixed(2));
  }

  return existing ?? null;
}

const allowedRarities = new Set<CarRarity>(["comum", "incomum", "raro", "epico", "lendario"]);

function normalizeRarity(value?: string | null): CarRarity {
  if (value && allowedRarities.has(value as CarRarity)) {
    return value as CarRarity;
  }

  return "comum";
}

export async function listApprovedCars(search = "") {
  const query = search.trim();
  const cars = await db.car.findMany({
    where: {
      reviewStatus: "approved",
      OR: query
        ? [
            { brand: { contains: query, mode: "insensitive" } },
            { model: { contains: query, mode: "insensitive" } },
            { version: { contains: query, mode: "insensitive" } },
            { sourceName: { contains: query, mode: "insensitive" } },
          ]
        : undefined,
    },
    orderBy: [
      { brand: "asc" },
      { model: "asc" },
      { year: "desc" },
    ],
  });

  return cars.map(mapCar);
}

export async function listPendingCars() {
  const cars = await db.car.findMany({
    where: { reviewStatus: "needs_review" },
    orderBy: [{ createdAt: "desc" }],
  });

  return cars.map(mapCar);
}

export async function getCarById(id: string) {
  const car = await db.car.findUnique({ where: { id } });
  return car ? mapCar(car as RawCarRow) : null;
}

export async function listBattleApprovedCars() {
  const cars = await db.car.findMany({
    where: { reviewStatus: "approved" },
    orderBy: [{ createdAt: "desc" }],
  });

  return cars.map(mapCar);
}

export async function countApprovedCars() {
  return db.car.count({ where: { reviewStatus: "approved" } });
}

export async function upsertCarFromImport(params: {
  rawId: string;
  sourceName: string;
  sourceUrl: string;
  data: ReviewCarUpdate;
}) {
  const { rawId, sourceName, sourceUrl, data } = params;
  const powerToWeightKgPerCv = recalculatePowerToWeight(data.powerCv, data.weightKg, data.powerToWeightKgPerCv);

  const payload = {
    rawId,
    sourceName,
    sourceUrl,
    brand: data.brand ?? null,
    model: data.model ?? null,
    version: data.version ?? null,
    year: data.year ?? null,
    category: data.category ?? null,
    rarity: normalizeRarity(data.rarity),
    fuel: data.fuel ?? null,
    powerCv: data.powerCv ?? null,
    torqueKgfm: data.torqueKgfm ?? null,
    weightKg: data.weightKg ?? null,
    powerToWeightKgPerCv,
    zeroToHundredSeconds: data.zeroToHundredSeconds ?? null,
    topSpeedKmh: data.topSpeedKmh ?? null,
    cityConsumptionKml: data.cityConsumptionKml ?? null,
    roadConsumptionKml: data.roadConsumptionKml ?? null,
    traction: data.traction ?? null,
    gearbox: data.gearbox ?? null,
    frontSuspension: data.frontSuspension ?? null,
    rearSuspension: data.rearSuspension ?? null,
    frontBrake: data.frontBrake ?? null,
    rearBrake: data.rearBrake ?? null,
    lengthMm: data.lengthMm ?? null,
    widthMm: data.widthMm ?? null,
    heightMm: data.heightMm ?? null,
    wheelbaseMm: data.wheelbaseMm ?? null,
    reviewStatus: data.reviewStatus ?? "needs_review",
    notes: data.notes ?? null,
  };

  const car = await db.car.upsert({
    where: { rawId },
    create: payload,
    update: payload,
  });

  return mapCar(car as RawCarRow);
}

export async function updateCarReview(carId: string, data: ReviewCarUpdate) {
  const current = await db.car.findUnique({
    where: { id: carId },
    select: {
      powerCv: true,
      weightKg: true,
      powerToWeightKgPerCv: true,
    },
  });

  const effectivePowerCv = data.powerCv !== undefined ? data.powerCv : current?.powerCv ?? null;
  const effectiveWeightKg = data.weightKg !== undefined ? data.weightKg : current?.weightKg ?? null;
  const powerToWeightKgPerCv = recalculatePowerToWeight(
    effectivePowerCv,
    effectiveWeightKg,
    data.powerToWeightKgPerCv ?? current?.powerToWeightKgPerCv ?? null,
  );
  const assign = <T,>(value: T | undefined) => (value === undefined ? undefined : value);

  const car = await db.car.update({
    where: { id: carId },
    data: {
      brand: assign(data.brand),
      model: assign(data.model),
      version: assign(data.version),
      year: assign(data.year),
      category: assign(data.category),
      rarity: data.rarity !== undefined ? normalizeRarity(data.rarity) : undefined,
      fuel: assign(data.fuel),
      powerCv: assign(data.powerCv),
      torqueKgfm: assign(data.torqueKgfm),
      weightKg: assign(data.weightKg),
      powerToWeightKgPerCv,
      zeroToHundredSeconds: assign(data.zeroToHundredSeconds),
      topSpeedKmh: assign(data.topSpeedKmh),
      cityConsumptionKml: assign(data.cityConsumptionKml),
      roadConsumptionKml: assign(data.roadConsumptionKml),
      traction: assign(data.traction),
      gearbox: assign(data.gearbox),
      frontSuspension: assign(data.frontSuspension),
      rearSuspension: assign(data.rearSuspension),
      frontBrake: assign(data.frontBrake),
      rearBrake: assign(data.rearBrake),
      lengthMm: assign(data.lengthMm),
      widthMm: assign(data.widthMm),
      heightMm: assign(data.heightMm),
      wheelbaseMm: assign(data.wheelbaseMm),
      reviewStatus: assign(data.reviewStatus),
      notes: assign(data.notes),
    },
  });

  return mapCar(car as RawCarRow);
}
