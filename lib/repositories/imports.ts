import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

type RawImportLog = {
  id: string;
  rawId: string | null;
  sourceUrl: string;
  level: string;
  message: string;
  details: unknown;
  createdAt: Date;
};

export async function listRecentImportLogs(limit = 12) {
  const logs = await db.importLog.findMany({
    orderBy: [{ createdAt: "desc" }],
    take: limit,
  });

  return logs.map((log: RawImportLog) => ({
    id: log.id,
    rawId: log.rawId,
    sourceUrl: log.sourceUrl,
    level: log.level,
    message: log.message,
    details: log.details,
    createdAt: log.createdAt.toISOString(),
  }));
}

export async function createImportLog(params: {
  rawId?: string | null;
  sourceUrl: string;
  level: string;
  message: string;
  details?: Record<string, unknown> | null;
}) {
  return db.importLog.create({
    data: {
      rawId: params.rawId ?? null,
      sourceUrl: params.sourceUrl,
      level: params.level,
      message: params.message,
      details: params.details ? (params.details as unknown as Prisma.InputJsonValue) : undefined,
    },
  });
}
