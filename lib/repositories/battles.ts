import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { BattleOutcome, CarRecord, Track } from "@/lib/domain";
import { resolveBattleOutcome } from "@/lib/scoring/battle";
import { listBattleApprovedCars } from "@/lib/repositories/cars";
import { getRandomTrack } from "@/lib/repositories/tracks";

type RawBattleRow = {
  id: string;
  trackId: string;
  carAId: string;
  carBId: string;
  winnerCarId: string | null;
  carAScore: number;
  carBScore: number;
  scoreDetails: unknown;
  explanation: string;
  createdAt: Date;
};

export async function buildRandomBattle() {
  const cars = await listBattleApprovedCars();
  if (cars.length < 2) {
    return null;
  }

  const track = await getRandomTrack();
  if (!track) {
    return null;
  }

  const indexes = new Set<number>();
  while (indexes.size < 2) {
    indexes.add(Math.floor(Math.random() * cars.length));
  }

  const [firstIndex, secondIndex] = [...indexes];
  const carA = cars[firstIndex] as CarRecord;
  const carB = cars[secondIndex] as CarRecord;
  const outcome = resolveBattleOutcome(carA, carB, track as Track);

  return outcome;
}

export async function saveBattle(outcome: BattleOutcome) {
  const battle = await db.battle.create({
    data: {
      trackId: outcome.track.id,
      carAId: outcome.carA.id,
      carBId: outcome.carB.id,
      winnerCarId: outcome.winnerId,
      carAScore: outcome.carAResult.total,
      carBScore: outcome.carBResult.total,
      scoreDetails: {
        carA: outcome.carAResult,
        carB: outcome.carBResult,
      } as unknown as Prisma.InputJsonValue,
      explanation: outcome.explanation,
    },
  });

  return battle as RawBattleRow;
}

export async function listRecentBattles(limit = 10) {
  const battles = await db.battle.findMany({
    take: limit,
    orderBy: [{ createdAt: "desc" }],
    include: {
      track: true,
      carA: true,
      carB: true,
      winnerCar: true,
    },
  });

  return battles;
}
