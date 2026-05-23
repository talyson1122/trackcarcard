import { clamp } from "@/lib/utils";

function safeValue(value: number) {
  return Number.isFinite(value) ? value : 0;
}

/**
 * Normalizes attributes where bigger values are better.
 * Example: power, torque, top speed and fuel consumption.
 */
export function normalizeHigherIsBetter(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return 0;
  if (max === min) return 50;

  const score = ((safeValue(value) - min) / (max - min)) * 100;
  return clamp(score, 0, 100);
}

/**
 * Normalizes attributes where lower values are better.
 * Example: 0-100 time and kg per cv.
 */
export function normalizeLowerIsBetter(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return 0;
  if (max === min) return 50;

  const score = ((max - safeValue(value)) / (max - min)) * 100;
  return clamp(score, 0, 100);
}
