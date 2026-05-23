import type { CarClass, CarRecord, ReviewStatus } from "@/lib/domain";
import { normalizeWhitespace, stripAccents } from "@/lib/utils";

const commonBrands = [
  "Abarth",
  "Alfa Romeo",
  "Aston Martin",
  "Audi",
  "BMW",
  "BYD",
  "Chery",
  "Chevrolet",
  "Citroen",
  "Dodge",
  "Ferrari",
  "Fiat",
  "Ford",
  "GWM",
  "Honda",
  "Hyundai",
  "Jaguar",
  "Jeep",
  "Kia",
  "Lamborghini",
  "Land Rover",
  "Lexus",
  "Maserati",
  "Mazda",
  "McLaren",
  "Mercedes-Benz",
  "Mini",
  "Mitsubishi",
  "Nissan",
  "Omoda",
  "Peugeot",
  "Porsche",
  "RAM",
  "Renault",
  "Rolls-Royce",
  "Seat",
  "Skoda",
  "Subaru",
  "Suzuki",
  "Tesla",
  "Toyota",
  "Volkswagen",
  "Volvo",
];

const classKeywords: Array<{ key: CarClass; patterns: string[] }> = [
  { key: "popular", patterns: ["popular", "entry", "básico"] },
  { key: "compacto", patterns: ["compacto", "hatch", "compact"] },
  { key: "sedan", patterns: ["sedan", "sed"] },
  { key: "suv", patterns: ["suv", "crossover"] },
  { key: "picape", patterns: ["picape", "pickup"] },
  { key: "esportivo", patterns: ["esportivo", "sport"] },
  { key: "luxo", patterns: ["luxo", "luxury", "premium"] },
  { key: "supercarro", patterns: ["supercarro", "hypercar"] },
  { key: "classico", patterns: ["classico", "classic"] },
  { key: "eletrico", patterns: ["eletrico", "electric", "ev"] },
  { key: "hibrido", patterns: ["hibrido", "hybrid"] },
];

function normalizeKey(value: string) {
  return stripAccents(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function extractFirstYear(text: string) {
  const years = text.match(/\b(19|20)\d{2}\b/g);
  if (!years?.length) return null;
  return Number(years[years.length - 1]);
}

function removeBrandFromTitle(title: string, brand: string | null) {
  if (!brand) return title;
  const pattern = new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`, "i");
  return title.replace(pattern, "").trim();
}

function detectBrand(title: string) {
  const normalizedTitle = normalizeKey(title);
  const sortedBrands = [...commonBrands].sort((a, b) => b.length - a.length);

  for (const brand of sortedBrands) {
    const normalizedBrand = normalizeKey(brand);
    if (
      normalizedTitle === normalizedBrand ||
      normalizedTitle.startsWith(`${normalizedBrand} `) ||
      normalizedTitle.includes(` ${normalizedBrand} `)
    ) {
      return brand;
    }
  }

  return null;
}

function detectCarClass(text: string): CarClass | null {
  const normalized = normalizeKey(text);
  for (const entry of classKeywords) {
    if (entry.patterns.some((pattern) => normalized.includes(pattern))) {
      return entry.key;
    }
  }
  return null;
}

function parseTitle(title: string) {
  const cleanedTitle = normalizeWhitespace(title)
    .replace(/\s*-\s*Carros na Web.*$/i, "")
    .replace(/\s*\|\s*Carros na Web.*$/i, "");

  const brand = detectBrand(cleanedTitle) ?? cleanedTitle.split(" ")[0] ?? null;
  const year = extractFirstYear(cleanedTitle);
  const withoutBrand = removeBrandFromTitle(cleanedTitle, brand);
  const withoutYear = withoutBrand.replace(/\b(19|20)\d{2}\b/g, "").trim();
  const titleParts = withoutYear.split(/\s+/).filter(Boolean);

  const model = titleParts[0] ?? null;
  const version = titleParts.slice(1).join(" ").trim() || null;

  return {
    brand,
    model,
    version,
    year,
    category: detectCarClass(cleanedTitle),
  };
}

export function parseNumberWithUnit(value: string | null | undefined) {
  if (!value) return null;

  const text = normalizeWhitespace(value)
    .replace(/\u00a0/g, " ")
    .replace(/,/g, "#DECIMAL#")
    .replace(/\.(?=\d{3}\b)/g, "")
    .replace(/#DECIMAL#/g, ".");

  const match = text.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;

  return Number(match[0]);
}

function extractUnit(value: string | null | undefined) {
  if (!value) return "";
  return normalizeKey(value);
}

function normalizePower(value: string | null | undefined) {
  const numeric = parseNumberWithUnit(value);
  if (numeric === null) return null;

  const unit = extractUnit(value);
  if (unit.includes("kw")) {
    return numeric * 1.35962;
  }

  if (unit.includes("hp")) {
    return numeric * 1.01387;
  }

  return numeric;
}

function normalizeTorque(value: string | null | undefined) {
  const numeric = parseNumberWithUnit(value);
  if (numeric === null) return null;

  const unit = extractUnit(value);
  if (unit.includes("nm")) {
    return numeric / 9.80665;
  }

  if (unit.includes("lb ft") || unit.includes("lbft")) {
    return numeric / 7.233;
  }

  return numeric;
}

function normalizeWeight(value: string | null | undefined) {
  const numeric = parseNumberWithUnit(value);
  if (numeric === null) return null;

  const unit = extractUnit(value);
  if (unit.includes("lb")) {
    return numeric / 2.20462;
  }

  return numeric;
}

function normalizeSpeed(value: string | null | undefined) {
  const numeric = parseNumberWithUnit(value);
  if (numeric === null) return null;

  const unit = extractUnit(value);
  if (unit.includes("mph")) {
    return numeric * 1.60934;
  }

  return numeric;
}

function normalizeSeconds(value: string | null | undefined) {
  const numeric = parseNumberWithUnit(value);
  return numeric === null ? null : numeric;
}

function normalizeDimension(value: string | null | undefined) {
  const numeric = parseNumberWithUnit(value);
  if (numeric === null) return null;

  const unit = extractUnit(value);
  if (unit.includes("cm")) {
    return numeric * 10;
  }

  if (unit.includes("m") && !unit.includes("mm")) {
    return numeric * 1000;
  }

  return numeric;
}

function normalizeConsumption(value: string | null | undefined) {
  const numeric = parseNumberWithUnit(value);
  if (numeric === null) return null;

  const unit = extractUnit(value);
  if (unit.includes("l/100")) {
    if (numeric === 0) return null;
    return 100 / numeric;
  }

  return numeric;
}

function normalizeTextValue(value: string | null | undefined) {
  if (!value) return null;
  const cleaned = normalizeWhitespace(value);
  return cleaned.length > 0 ? cleaned : null;
}

function normalizeCategory(value: string | null | undefined): CarClass | null {
  if (!value) return null;
  const normalized = normalizeKey(value);
  const match = classKeywords.find((entry) =>
    entry.patterns.some((pattern) => normalized.includes(pattern)),
  );
  return match?.key ?? null;
}

export interface ImportedCarCandidate {
  sourceName: string;
  sourceUrl: string;
  title: string;
  brand?: string | null;
  model?: string | null;
  version?: string | null;
  year?: number | null;
  category?: string | null;
  fuel?: string | null;
  power?: string | null;
  torque?: string | null;
  weight?: string | null;
  powerToWeight?: string | null;
  zeroToHundred?: string | null;
  topSpeed?: string | null;
  cityConsumption?: string | null;
  roadConsumption?: string | null;
  traction?: string | null;
  gearbox?: string | null;
  frontSuspension?: string | null;
  rearSuspension?: string | null;
  frontBrake?: string | null;
  rearBrake?: string | null;
  length?: string | null;
  width?: string | null;
  height?: string | null;
  wheelbase?: string | null;
}

export function normalizeImportedCar(candidate: ImportedCarCandidate): Omit<
  CarRecord,
  "id" | "rawId" | "reviewStatus" | "rarity"
> & { reviewStatus: ReviewStatus; category: CarClass | null } {
  const titleData = parseTitle(candidate.title);
  const brand = normalizeTextValue(candidate.brand) ?? titleData.brand;
  const model = normalizeTextValue(candidate.model) ?? titleData.model;
  const version = normalizeTextValue(candidate.version) ?? titleData.version;
  const year = candidate.year ?? titleData.year ?? null;
  const category = normalizeCategory(candidate.category) ?? titleData.category;

  const powerCv = normalizePower(candidate.power);
  const torqueKgfm = normalizeTorque(candidate.torque);
  const weightKg = normalizeWeight(candidate.weight);
  const zeroToHundredSeconds = normalizeSeconds(candidate.zeroToHundred);
  const topSpeedKmh = normalizeSpeed(candidate.topSpeed);
  const cityConsumptionKml = normalizeConsumption(candidate.cityConsumption);
  const roadConsumptionKml = normalizeConsumption(candidate.roadConsumption);
  const lengthMm = normalizeDimension(candidate.length);
  const widthMm = normalizeDimension(candidate.width);
  const heightMm = normalizeDimension(candidate.height);
  const wheelbaseMm = normalizeDimension(candidate.wheelbase);
  const powerToWeightKgPerCv =
    powerCv && weightKg
      ? Number((weightKg / powerCv).toFixed(2))
      : parseNumberWithUnit(candidate.powerToWeight);

  return {
    sourceName: candidate.sourceName,
    sourceUrl: candidate.sourceUrl,
    brand,
    model,
    version,
    year,
    category,
    fuel: normalizeTextValue(candidate.fuel),
    powerCv,
    torqueKgfm,
    weightKg,
    powerToWeightKgPerCv,
    zeroToHundredSeconds,
    topSpeedKmh,
    cityConsumptionKml,
    roadConsumptionKml,
    traction: normalizeTextValue(candidate.traction),
    gearbox: normalizeTextValue(candidate.gearbox),
    frontSuspension: normalizeTextValue(candidate.frontSuspension),
    rearSuspension: normalizeTextValue(candidate.rearSuspension),
    frontBrake: normalizeTextValue(candidate.frontBrake),
    rearBrake: normalizeTextValue(candidate.rearBrake),
    lengthMm,
    widthMm,
    heightMm,
    wheelbaseMm,
    reviewStatus: "needs_review",
    notes: null,
  };
}
