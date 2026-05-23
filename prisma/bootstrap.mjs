import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const statements = [
  `PRAGMA foreign_keys = ON;`,
  `CREATE TABLE IF NOT EXISTS cars_raw (
    id TEXT PRIMARY KEY NOT NULL,
    sourceName TEXT NOT NULL,
    sourceUrl TEXT NOT NULL UNIQUE,
    rawHtml TEXT,
    rawText TEXT,
    parsedData TEXT,
    importStatus TEXT NOT NULL DEFAULT 'pending',
    errorMessage TEXT,
    importedAt DATETIME,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE INDEX IF NOT EXISTS cars_raw_importStatus_idx ON cars_raw(importStatus);`,
  `CREATE TABLE IF NOT EXISTS cars (
    id TEXT PRIMARY KEY NOT NULL,
    rawId TEXT UNIQUE,
    sourceName TEXT NOT NULL,
    sourceUrl TEXT NOT NULL UNIQUE,
    brand TEXT,
    model TEXT,
    version TEXT,
    year INTEGER,
    category TEXT,
    rarity TEXT NOT NULL DEFAULT 'comum',
    fuel TEXT,
    powerCv REAL,
    torqueKgfm REAL,
    weightKg REAL,
    powerToWeightKgPerCv REAL,
    zeroToHundredSeconds REAL,
    topSpeedKmh REAL,
    cityConsumptionKml REAL,
    roadConsumptionKml REAL,
    traction TEXT,
    gearbox TEXT,
    frontSuspension TEXT,
    rearSuspension TEXT,
    frontBrake TEXT,
    rearBrake TEXT,
    lengthMm REAL,
    widthMm REAL,
    heightMm REAL,
    wheelbaseMm REAL,
    reviewStatus TEXT NOT NULL DEFAULT 'needs_review',
    notes TEXT,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (rawId) REFERENCES cars_raw(id) ON DELETE SET NULL
  );`,
  `CREATE INDEX IF NOT EXISTS cars_rawId_idx ON cars(rawId);`,
  `CREATE INDEX IF NOT EXISTS cars_reviewStatus_idx ON cars(reviewStatus);`,
  `CREATE INDEX IF NOT EXISTS cars_brand_idx ON cars(brand);`,
  `CREATE INDEX IF NOT EXISTS cars_model_idx ON cars(model);`,
  `CREATE TABLE IF NOT EXISTS tracks (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    type TEXT NOT NULL,
    description TEXT NOT NULL,
    powerWeight REAL NOT NULL,
    torqueWeight REAL NOT NULL,
    accelerationWeight REAL NOT NULL,
    topSpeedWeight REAL NOT NULL,
    powerToWeightWeight REAL NOT NULL,
    comfortWeight REAL NOT NULL,
    handlingWeight REAL NOT NULL,
    brakeWeight REAL NOT NULL,
    efficiencyWeight REAL NOT NULL,
    suspensionWeight REAL NOT NULL,
    isActive INTEGER NOT NULL DEFAULT 1,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  );`,
  `CREATE TABLE IF NOT EXISTS battles (
    id TEXT PRIMARY KEY NOT NULL,
    trackId TEXT NOT NULL,
    carAId TEXT NOT NULL,
    carBId TEXT NOT NULL,
    winnerCarId TEXT,
    carAScore REAL NOT NULL,
    carBScore REAL NOT NULL,
    scoreDetails TEXT NOT NULL,
    explanation TEXT NOT NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (trackId) REFERENCES tracks(id) ON DELETE RESTRICT,
    FOREIGN KEY (carAId) REFERENCES cars(id) ON DELETE RESTRICT,
    FOREIGN KEY (carBId) REFERENCES cars(id) ON DELETE RESTRICT,
    FOREIGN KEY (winnerCarId) REFERENCES cars(id) ON DELETE SET NULL
  );`,
  `CREATE INDEX IF NOT EXISTS battles_createdAt_idx ON battles(createdAt);`,
  `CREATE TABLE IF NOT EXISTS import_logs (
    id TEXT PRIMARY KEY NOT NULL,
    rawId TEXT,
    sourceUrl TEXT NOT NULL,
    level TEXT NOT NULL,
    message TEXT NOT NULL,
    details TEXT,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (rawId) REFERENCES cars_raw(id) ON DELETE SET NULL
  );`,
  `CREATE INDEX IF NOT EXISTS import_logs_createdAt_idx ON import_logs(createdAt);`,
  `CREATE INDEX IF NOT EXISTS import_logs_level_idx ON import_logs(level);`,
];

async function ensureDatabaseSchema() {
  for (const statement of statements) {
    await db.$executeRawUnsafe(statement);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  ensureDatabaseSchema()
    .then(() => {
      console.log("SQLite schema ready.");
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await db.$disconnect();
    });
}

export { ensureDatabaseSchema };
