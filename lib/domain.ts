export type ReviewStatus = "needs_review" | "approved" | "rejected";
export type ImportStatus = "pending" | "imported" | "parse_error";
export type CarClass =
  | "popular"
  | "compacto"
  | "sedan"
  | "suv"
  | "picape"
  | "esportivo"
  | "luxo"
  | "supercarro"
  | "classico"
  | "eletrico"
  | "hibrido";

export interface Track {
  id: string;
  slug: string;
  name: string;
  country: string;
  type: string;
  description: string;
  powerWeight: number;
  torqueWeight: number;
  accelerationWeight: number;
  topSpeedWeight: number;
  powerToWeightWeight: number;
  comfortWeight: number;
  handlingWeight: number;
  brakeWeight: number;
  efficiencyWeight: number;
  suspensionWeight: number;
}

export interface CarRecord {
  id: string;
  rawId?: string | null;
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
  notes?: string | null;
}

export interface CarStatsBreakdown {
  performance: number;
  comfort: number;
  efficiency: number;
  handling: number;
  brake: number;
  suspension: number;
}

export interface TrackBattleResult {
  total: number;
  breakdown: CarStatsBreakdown;
  track: Track;
  carId: string;
}

export interface BattleOutcome {
  track: Track;
  carA: CarRecord;
  carB: CarRecord;
  carAResult: TrackBattleResult;
  carBResult: TrackBattleResult;
  winnerId: string | null;
  explanation: string;
}
