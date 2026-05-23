import { db } from "@/lib/db";
import type { Track } from "@/lib/domain";
import { trackSeedData } from "@/lib/tracks/trackSeed";
import type { TrackType } from "@prisma/client";

type RawTrackRow = {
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
};

function mapTrack(row: RawTrackRow): Track {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    country: row.country,
    type: row.type,
    description: row.description,
    powerWeight: row.powerWeight,
    torqueWeight: row.torqueWeight,
    accelerationWeight: row.accelerationWeight,
    topSpeedWeight: row.topSpeedWeight,
    powerToWeightWeight: row.powerToWeightWeight,
    comfortWeight: row.comfortWeight,
    handlingWeight: row.handlingWeight,
    brakeWeight: row.brakeWeight,
    efficiencyWeight: row.efficiencyWeight,
    suspensionWeight: row.suspensionWeight,
  };
}

const allowedTrackTypes = new Set<TrackType>(["circuit", "street", "highway", "mountain", "drag", "endurance", "mixed"]);

function normalizeTrackType(value: string): TrackType {
  if (allowedTrackTypes.has(value as TrackType)) {
    return value as TrackType;
  }

  return "mixed";
}

export async function listTracks() {
  const tracks = await db.track.findMany({
    where: { isActive: true },
    orderBy: [{ name: "asc" }],
  });

  return tracks.map(mapTrack);
}

export async function getRandomTrack() {
  const tracks = await listTracks();
  if (!tracks.length) return null;
  return tracks[Math.floor(Math.random() * tracks.length)];
}

export async function seedTracks() {
  for (const track of trackSeedData) {
    await db.track.upsert({
      where: { slug: track.slug },
      create: {
        slug: track.slug,
        name: track.name,
        country: track.country,
        type: normalizeTrackType(track.type),
        description: track.description,
        powerWeight: track.powerWeight,
        torqueWeight: track.torqueWeight,
        accelerationWeight: track.accelerationWeight,
        topSpeedWeight: track.topSpeedWeight,
        powerToWeightWeight: track.powerToWeightWeight,
        comfortWeight: track.comfortWeight,
        handlingWeight: track.handlingWeight,
        brakeWeight: track.brakeWeight,
        efficiencyWeight: track.efficiencyWeight,
        suspensionWeight: track.suspensionWeight,
      },
      update: {
        name: track.name,
        country: track.country,
        type: normalizeTrackType(track.type),
        description: track.description,
        powerWeight: track.powerWeight,
        torqueWeight: track.torqueWeight,
        accelerationWeight: track.accelerationWeight,
        topSpeedWeight: track.topSpeedWeight,
        powerToWeightWeight: track.powerToWeightWeight,
        comfortWeight: track.comfortWeight,
        handlingWeight: track.handlingWeight,
        brakeWeight: track.brakeWeight,
        efficiencyWeight: track.efficiencyWeight,
        suspensionWeight: track.suspensionWeight,
        isActive: true,
      },
    });
  }
}
