import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { ReviewStatus } from "@/lib/domain";
import { normalizeImportedCar } from "@/lib/cars/normalizer";
import { createImportLog } from "@/lib/repositories/imports";
import { parseCarrosNaWebHtml } from "@/lib/importers/carrosNaWebParser";
import {
  extractCatalogDetailUrls,
  fetchCarrosNaWebPage,
  isCatalogUrl,
  isDetailUrl,
  looksLikePlaceholderDetailPage,
} from "@/lib/importers/carrosNaWebSource";
import { normalizeWhitespace, sleep } from "@/lib/utils";

export interface ImportResult {
  url: string;
  ok: boolean;
  rawId?: string;
  carId?: string;
  reviewStatus?: ReviewStatus;
  message: string;
  missingFields?: string[];
}

const requiredFields: Array<keyof ReturnType<typeof normalizeImportedCar>> = [
  "brand",
  "model",
  "version",
  "year",
  "powerCv",
  "torqueKgfm",
  "weightKg",
  "powerToWeightKgPerCv",
  "zeroToHundredSeconds",
  "topSpeedKmh",
  "cityConsumptionKml",
  "roadConsumptionKml",
  "traction",
  "gearbox",
  "fuel",
  "frontSuspension",
  "rearSuspension",
  "frontBrake",
  "rearBrake",
  "lengthMm",
  "widthMm",
  "heightMm",
  "wheelbaseMm",
  "sourceUrl",
];

function validateControlledUrl(url: string) {
  const parsed = new URL(url);
  const host = parsed.hostname.toLowerCase();
  const allowedHosts = new Set(["carrosnaweb.com.br", "www.carrosnaweb.com.br", "m.carrosnaweb.com.br"]);

  if (!allowedHosts.has(host)) {
    throw new Error("A importacao controlada aceita apenas URLs do Carros na Web.");
  }

  return parsed.toString();
}

function getMissingFields(car: ReturnType<typeof normalizeImportedCar>) {
  return requiredFields
    .filter((field) => {
      const value = car[field];
      return value === null || value === undefined || value === "";
    })
    .map((field) => field.toString());
}

async function saveDetailImport(params: {
  url: string;
  html: string;
  sourceUrl: string;
  rawSourceName?: string;
}) {
  const parsed = parseCarrosNaWebHtml(params.html, params.url);
  const normalized = normalizeImportedCar(parsed);
  const missingFields = getMissingFields(normalized);
  const reviewStatus: ReviewStatus = "needs_review";

  const raw = await db.carsRaw.upsert({
    where: { sourceUrl: params.url },
    create: {
      sourceName: params.rawSourceName ?? parsed.sourceName,
      sourceUrl: params.url,
      rawHtml: parsed.rawHtml,
      rawText: parsed.rawText,
      parsedData: {
        title: parsed.title,
        fields: parsed.parsedPairs,
        sourceType: "detail",
        sourcePageUrl: params.sourceUrl,
      } as Prisma.InputJsonValue,
      importStatus: "imported",
      errorMessage: null,
      importedAt: new Date(),
    },
    update: {
      sourceName: params.rawSourceName ?? parsed.sourceName,
      rawHtml: parsed.rawHtml,
      rawText: parsed.rawText,
      parsedData: {
        title: parsed.title,
        fields: parsed.parsedPairs,
        sourceType: "detail",
        sourcePageUrl: params.sourceUrl,
      } as Prisma.InputJsonValue,
      importStatus: "imported",
      errorMessage: null,
      importedAt: new Date(),
    },
  });

  const car = await db.car.upsert({
    where: { rawId: raw.id },
    create: {
      rawId: raw.id,
      ...normalized,
      reviewStatus,
      notes: missingFields.length ? `Campos a revisar: ${missingFields.join(", ")}` : null,
    },
    update: {
      sourceName: normalized.sourceName,
      sourceUrl: normalized.sourceUrl,
      brand: normalized.brand,
      model: normalized.model,
      version: normalized.version,
      year: normalized.year,
      category: normalized.category,
      fuel: normalized.fuel,
      powerCv: normalized.powerCv,
      torqueKgfm: normalized.torqueKgfm,
      weightKg: normalized.weightKg,
      powerToWeightKgPerCv: normalized.powerToWeightKgPerCv,
      zeroToHundredSeconds: normalized.zeroToHundredSeconds,
      topSpeedKmh: normalized.topSpeedKmh,
      cityConsumptionKml: normalized.cityConsumptionKml,
      roadConsumptionKml: normalized.roadConsumptionKml,
      traction: normalized.traction,
      gearbox: normalized.gearbox,
      frontSuspension: normalized.frontSuspension,
      rearSuspension: normalized.rearSuspension,
      frontBrake: normalized.frontBrake,
      rearBrake: normalized.rearBrake,
      lengthMm: normalized.lengthMm,
      widthMm: normalized.widthMm,
      heightMm: normalized.heightMm,
      wheelbaseMm: normalized.wheelbaseMm,
      reviewStatus,
      notes: missingFields.length ? `Campos a revisar: ${missingFields.join(", ")}` : null,
    },
  });

  await createImportLog({
    rawId: raw.id,
    sourceUrl: params.url,
    level: "info",
    message: "Importacao concluida com sucesso.",
    details: { carId: car.id, missingFields, sourceType: "detail" },
  });

  return {
    url: params.url,
    ok: true,
    rawId: raw.id,
    carId: car.id,
    reviewStatus,
    message: missingFields.length
      ? `Importado com revisao pendente. Campos ausentes: ${missingFields.join(", ")}`
      : "Importado com revisao pendente.",
    missingFields,
  } satisfies ImportResult;
}

async function saveCatalogImport(params: {
  url: string;
  html: string;
  title: string;
  detailUrls: string[];
}) {
  const raw = await db.carsRaw.upsert({
    where: { sourceUrl: params.url },
    create: {
      sourceName: "Carros na Web",
      sourceUrl: params.url,
      rawHtml: params.html,
      rawText: params.title,
      parsedData: {
        title: params.title,
        sourceType: "catalog",
        detailUrls: params.detailUrls,
        detailCount: params.detailUrls.length,
      } as Prisma.InputJsonValue,
      importStatus: "imported",
      errorMessage: null,
      importedAt: new Date(),
    },
    update: {
      sourceName: "Carros na Web",
      rawHtml: params.html,
      rawText: params.title,
      parsedData: {
        title: params.title,
        sourceType: "catalog",
        detailUrls: params.detailUrls,
        detailCount: params.detailUrls.length,
      } as Prisma.InputJsonValue,
      importStatus: "imported",
      errorMessage: null,
      importedAt: new Date(),
    },
  });

  await createImportLog({
    rawId: raw.id,
    sourceUrl: params.url,
    level: "info",
    message: `Catalogo expandido em ${params.detailUrls.length} fichas.`,
    details: { detailUrls: params.detailUrls, detailCount: params.detailUrls.length, sourceType: "catalog" },
  });

  return raw;
}

async function saveImportFailure(params: { url: string; message: string; rawHtml?: string | null; rawText?: string | null }) {
  const raw = await db.carsRaw.upsert({
    where: { sourceUrl: params.url },
    create: {
      sourceName: "Carros na Web",
      sourceUrl: params.url,
      rawHtml: params.rawHtml ?? null,
      rawText: params.rawText ?? null,
      parsedData: Prisma.DbNull,
      importStatus: "parse_error",
      errorMessage: params.message,
      importedAt: null,
    },
    update: {
      sourceName: "Carros na Web",
      rawHtml: params.rawHtml ?? null,
      rawText: params.rawText ?? null,
      parsedData: Prisma.DbNull,
      importStatus: "parse_error",
      errorMessage: params.message,
    },
  });

  await createImportLog({
    rawId: raw.id,
    sourceUrl: params.url,
    level: "error",
    message: params.message,
    details: { sourceUrl: params.url },
  });

  return raw;
}

async function bootstrapSessionCookie(mobile = false) {
  const bootstrapUrl = mobile
    ? "https://www.carrosnaweb.com.br/m/default.asp?mobile=1"
    : "https://www.carrosnaweb.com.br/default.asp";
  const response = await fetchCarrosNaWebPage(bootstrapUrl, {
    referer: bootstrapUrl,
    mobile,
  });

  return response.cookie;
}

async function fetchCatalogPage(url: string) {
  const mobile = new URL(url).pathname.startsWith("/m/");
  const bootstrapCookie = await bootstrapSessionCookie(mobile);
  const page = await fetchCarrosNaWebPage(url, {
    referer: mobile
      ? "https://www.carrosnaweb.com.br/m/default.asp?mobile=1"
      : "https://www.carrosnaweb.com.br/default.asp",
    cookie: bootstrapCookie,
    mobile,
  });

  return page;
}

async function fetchDetailPage(url: string, referer?: string, cookie?: string | null) {
  const mobile = new URL(url).pathname.startsWith("/m/");
  const initialReferer =
    referer ?? (mobile ? "https://www.carrosnaweb.com.br/m/default.asp?mobile=1" : "https://www.carrosnaweb.com.br/default.asp");

  const firstResponse = await fetchCarrosNaWebPage(url, {
    referer: initialReferer,
    cookie: cookie ?? null,
    mobile,
  });

  if (firstResponse.status === 200 && !looksLikePlaceholderDetailPage(firstResponse.html)) {
    return firstResponse;
  }

  await sleep(900);
  const bootstrapCookie = await bootstrapSessionCookie(mobile);
  const secondResponse = await fetchCarrosNaWebPage(url, {
    referer: referer ?? (mobile ? "https://www.carrosnaweb.com.br/m/default.asp?mobile=1" : "https://www.carrosnaweb.com.br/avancada.asp"),
    cookie: bootstrapCookie,
    mobile,
  });

  if (secondResponse.status === 200 && !looksLikePlaceholderDetailPage(secondResponse.html)) {
    return secondResponse;
  }

  await sleep(900);
  const thirdResponse = await fetchCarrosNaWebPage(url, {
    referer: mobile ? "https://www.carrosnaweb.com.br/m/catalogo.asp" : "https://www.carrosnaweb.com.br/catalogo.asp",
    cookie: bootstrapCookie,
    mobile,
  });

  if (thirdResponse.status === 200 && !looksLikePlaceholderDetailPage(thirdResponse.html)) {
    return thirdResponse;
  }

  const lastHtml = thirdResponse.html || secondResponse.html || firstResponse.html;
  const lastStatus = thirdResponse.status || secondResponse.status || firstResponse.status;

  throw new Error(
    lastStatus === 200 && looksLikePlaceholderDetailPage(lastHtml)
      ? "A ficha nao retornou dados tecnicos validos."
      : `HTTP ${lastStatus} ao baixar a pagina.`,
  );
}

async function importDetailUrl(url: string, options: { referer?: string; cookie?: string | null } = {}) {
  const safeUrl = validateControlledUrl(url);

  try {
    const response = await fetchDetailPage(safeUrl, options.referer, options.cookie);
    return await saveDetailImport({
      url: safeUrl,
      html: response.html,
      sourceUrl: options.referer ?? safeUrl,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido na importacao.";
    const raw = await saveImportFailure({
      url: safeUrl,
      message,
    });

    return {
      url: safeUrl,
      ok: false,
      rawId: raw.id,
      message,
    } satisfies ImportResult;
  }
}

async function importCatalogUrl(url: string, delayMs = 1200): Promise<ImportResult[]> {
  const safeUrl = validateControlledUrl(url);
  const results: ImportResult[] = [];

  try {
    const page = await fetchCatalogPage(safeUrl);
    const detailUrls = extractCatalogDetailUrls(page.html, page.finalUrl || safeUrl);
    const raw = await saveCatalogImport({
      url: safeUrl,
      html: page.html,
      title: normalizeWhitespace(page.html.includes("<title>") ? (page.html.match(/<title>(.*?)<\/title>/i)?.[1] ?? "Carros na Web") : "Carros na Web"),
      detailUrls,
    });

    results.push({
      url: safeUrl,
      ok: detailUrls.length > 0,
      rawId: raw.id,
      message: detailUrls.length
        ? `Catalogo expandido em ${detailUrls.length} fichas.`
        : "Catalogo sem fichas tecnicas encontradas.",
    });

    if (!detailUrls.length) {
      return results;
    }

    await sleep(delayMs);

    for (const [index, detailUrl] of detailUrls.entries()) {
      if (index > 0) {
        await sleep(delayMs);
      }

      results.push(await importDetailUrl(detailUrl, { referer: safeUrl, cookie: page.cookie }));
    }

    return results;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido na importacao.";
    const raw = await saveImportFailure({
      url: safeUrl,
      message,
    });

    results.push({
      url: safeUrl,
      ok: false,
      rawId: raw.id,
      message,
    });

    return results;
  }
}

async function importSourceUrl(url: string, delayMs = 1200): Promise<ImportResult[]> {
  if (isCatalogUrl(url)) {
    return importCatalogUrl(url, delayMs);
  }

  if (isDetailUrl(url)) {
    return [await importDetailUrl(url)];
  }

  throw new Error("A importacao controlada aceita apenas URLs do Carros na Web.");
}

export async function importCarsByUrls(urls: string[], delayMs = 1200) {
  const results: ImportResult[] = [];

  for (const [index, url] of urls.entries()) {
    if (index > 0) {
      await sleep(delayMs);
    }

    const imported = await importSourceUrl(url, delayMs);
    results.push(...imported);
  }

  return results;
}
