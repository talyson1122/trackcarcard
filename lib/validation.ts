import { z } from "zod";

const nullableNumber = z.union([z.number(), z.string()]).transform((value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  const numeric = Number(trimmed.replace(",", "."));
  return Number.isFinite(numeric) ? numeric : null;
});

export const importUrlsSchema = z.object({
  urls: z.array(z.string().url()).min(1).max(20),
  delayMs: z.number().int().min(500).max(10_000).default(1200),
});

export const reviewUpdateSchema = z.object({
  brand: z.string().nullable().optional(),
  model: z.string().nullable().optional(),
  version: z.string().nullable().optional(),
  year: nullableNumber.optional(),
  category: z
    .enum(["popular", "compacto", "sedan", "suv", "picape", "esportivo", "luxo", "supercarro", "classico", "eletrico", "hibrido"])
    .nullable()
    .optional(),
  rarity: z.string().optional(),
  fuel: z.string().nullable().optional(),
  powerCv: nullableNumber.optional(),
  torqueKgfm: nullableNumber.optional(),
  weightKg: nullableNumber.optional(),
  powerToWeightKgPerCv: nullableNumber.optional(),
  zeroToHundredSeconds: nullableNumber.optional(),
  topSpeedKmh: nullableNumber.optional(),
  cityConsumptionKml: nullableNumber.optional(),
  roadConsumptionKml: nullableNumber.optional(),
  traction: z.string().nullable().optional(),
  gearbox: z.string().nullable().optional(),
  frontSuspension: z.string().nullable().optional(),
  rearSuspension: z.string().nullable().optional(),
  frontBrake: z.string().nullable().optional(),
  rearBrake: z.string().nullable().optional(),
  lengthMm: nullableNumber.optional(),
  widthMm: nullableNumber.optional(),
  heightMm: nullableNumber.optional(),
  wheelbaseMm: nullableNumber.optional(),
  reviewStatus: z.enum(["needs_review", "approved", "rejected"]).optional(),
  notes: z.string().nullable().optional(),
});

export type ImportUrlsInput = z.infer<typeof importUrlsSchema>;
export type ReviewUpdateInput = z.infer<typeof reviewUpdateSchema>;
