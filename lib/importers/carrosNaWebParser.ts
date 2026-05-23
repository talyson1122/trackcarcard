import * as cheerio from "cheerio";
import type { ImportedCarCandidate } from "@/lib/cars/normalizer";
import { normalizeWhitespace, stripAccents } from "@/lib/utils";

type ParsedEntry = {
  section: string | null;
  key: string;
  value: string;
};

type FieldLookup = {
  aliases: string[];
  sections?: string[];
  matchMode?: "includes" | "word";
};

const fieldLookups: Record<keyof Omit<ImportedCarCandidate, "sourceName" | "sourceUrl" | "title">, FieldLookup> = {
  brand: { aliases: ["marca", "brand", "fabricante"] },
  model: { aliases: ["modelo", "model"] },
  version: { aliases: ["versao", "version"] },
  year: { aliases: ["ano", "year"], matchMode: "word" },
  category: { aliases: ["categoria", "classificacao", "segmento"] },
  fuel: { aliases: ["combustivel", "fuel"] },
  power: { sections: ["motor"], aliases: ["potencia maxima", "potencia", "power"] },
  torque: { sections: ["motor"], aliases: ["torque maximo", "torque"] },
  weight: { sections: ["dimensoes"], aliases: ["peso"] },
  powerToWeight: { sections: ["motor"], aliases: ["peso potencia", "kg cv", "kg por cv"] },
  zeroToHundred: { sections: ["desempenho"], aliases: ["aceleracao 0 100 km h", "0 a 100 km h", "0 100 km h", "0 100"] },
  topSpeed: { sections: ["desempenho"], aliases: ["velocidade maxima"] },
  cityConsumption: { sections: ["consumo"], aliases: ["urbano", "consumo urbano"] },
  roadConsumption: { sections: ["consumo"], aliases: ["rodoviario", "consumo rodoviario"] },
  traction: { sections: ["transmissao"], aliases: ["tracao"] },
  gearbox: { sections: ["transmissao"], aliases: ["cambio", "transmissao"] },
  frontSuspension: { sections: ["suspensao"], aliases: ["dianteira"] },
  rearSuspension: { sections: ["suspensao"], aliases: ["traseira"] },
  frontBrake: { sections: ["freios"], aliases: ["dianteiros", "dianteiro"] },
  rearBrake: { sections: ["freios"], aliases: ["traseiros", "traseiro"] },
  length: { sections: ["dimensoes"], aliases: ["comprimento"] },
  width: { sections: ["dimensoes"], aliases: ["largura"] },
  height: { sections: ["dimensoes"], aliases: ["altura"] },
  wheelbase: { sections: ["dimensoes"], aliases: ["distancia entre eixos", "entre eixos"] },
};

const sectionLabels = new Set([
  "motor",
  "transmissao",
  "suspensao",
  "freios",
  "direcao",
  "pneus",
  "dimensoes",
  "aerodinamica",
  "desempenho",
  "consumo",
  "autonomia",
  "equipamentos",
]);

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

const classKeywords: Array<{ key: ImportedCarCandidate["category"]; patterns: string[] }> = [
  { key: "popular", patterns: ["popular", "entry", "basico"] },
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
  return stripAccents(value)
    .replace(/\uFFFD+/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizePairKey(value: string) {
  return normalizeKey(value).replace(/\s+/g, " ");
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

function detectCarClass(text: string) {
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
    .replace(/^Carros na Web\s*[-|]\s*/i, "")
    .replace(/\s*[-|]\s*Carros na Web.*$/i, "")
    .replace(/\s*[-|]\s*Ficha\s+T[eé]cnica.*$/i, "")
    .replace(/\s*[-|]\s*Cat[aá]logo.*$/i, "");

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

function extractTitle($: cheerio.CheerioAPI) {
  const candidates = [$('meta[property="og:title"]').attr("content"), $("h1").first().text(), $("title").text()];
  return normalizeWhitespace(candidates.find(Boolean) ?? "Carros na Web ficha tecnica");
}

function collectPairs($: cheerio.CheerioAPI) {
  const pairs: ParsedEntry[] = [];
  const seen = new Set<string>();
  let currentSection: string | null = null;

  const addPair = (section: string | null, key: string, value: string) => {
    const cleanKey = normalizeWhitespace(key);
    const cleanValue = normalizeWhitespace(value);
    if (!cleanKey || !cleanValue) return;

    const signature = `${section ?? ""}::${normalizePairKey(cleanKey)}::${normalizePairKey(cleanValue)}`;
    if (seen.has(signature)) return;

    seen.add(signature);
    pairs.push({ section, key: cleanKey, value: cleanValue });
  };

  $("tr").each((_, row) => {
    const cells = $(row)
      .find("th,td")
      .map((_, cell) => normalizeWhitespace($(cell).text()))
      .get()
      .filter(Boolean);

    const normalizedRow = normalizeKey($(row).text());
    if (cells.length === 1 && sectionLabels.has(normalizedRow)) {
      currentSection = normalizedRow;
      return;
    }

    if (cells.length >= 2) {
      for (let index = 0; index + 1 < cells.length; index += 2) {
        addPair(currentSection, cells[index], cells[index + 1]);
      }
    }
  });

  $("dt").each((_, dt) => {
    const key = normalizeWhitespace($(dt).text());
    const value = normalizeWhitespace($(dt).next("dd").text());
    if (key && value) {
      addPair(currentSection, key, value);
    }
  });

  $("body")
    .find("p,li,div,span")
    .each((_, element) => {
      const text = normalizeWhitespace($(element).text());
      if (text.length < 8 || text.length > 250) return;

      const index = text.indexOf(":");
      if (index > 0 && index < text.length - 1) {
        addPair(currentSection, text.slice(0, index), text.slice(index + 1));
      }
    });

  return pairs;
}

function findValue(pairs: ParsedEntry[], rawText: string, lookup: FieldLookup) {
  const normalizedAliases = lookup.aliases.map((alias) => normalizeKey(alias));
  const normalizedSections = lookup.sections?.map((section) => normalizeKey(section)) ?? null;

  for (const pair of pairs) {
    if (normalizedSections && pair.section) {
      const sectionKey = normalizeKey(pair.section);
      if (!normalizedSections.includes(sectionKey)) {
        continue;
      }
    }

    const key = normalizePairKey(pair.key);
    const matches = lookup.matchMode === "word"
      ? normalizedAliases.some((alias) => new RegExp(`\\b${alias}\\b`, "i").test(key))
      : normalizedAliases.some((alias) => key.includes(alias));

    if (matches) {
      return pair.value;
    }
  }

  const normalizedRaw = normalizeWhitespace(stripAccents(rawText)).toLowerCase();
  for (const alias of normalizedAliases) {
    const regex = new RegExp(`\\b${alias}\\b\\s*[:\\-]?\\s*([^\\n\\|;]+)`, "i");
    const match = normalizedRaw.match(regex);
    if (match?.[1]) {
      return normalizeWhitespace(match[1]);
    }
  }

  return null;
}

function buildCandidateFromTitle(title: string) {
  const cleanTitle = title
    .replace(/^Carros na Web\s*[-|]\s*/i, "")
    .replace(/\s*[-|]\s*Carros na Web.*$/i, "")
    .replace(/\s*[-|]\s*Ficha\s+T[eé]cnica.*$/i, "")
    .replace(/\s*[-|]\s*Cat[aá]logo.*$/i, "")
    .trim();

  const yearMatch = cleanTitle.match(/\b(19|20)\d{2}\b/g);
  const year = yearMatch?.length ? Number(yearMatch[yearMatch.length - 1]) : null;

  return { cleanTitle, year };
}

export function parseCarrosNaWebHtml(html: string, sourceUrl: string): ImportedCarCandidate & {
  rawHtml: string;
  rawText: string;
  parsedPairs: ParsedEntry[];
} {
  const $ = cheerio.load(html);
  const title = extractTitle($);
  const pairs = collectPairs($);
  const bodyText = normalizeWhitespace($("body").text());
  const pairText = pairs.map((pair) => `${pair.section ? `${pair.section} > ` : ""}${pair.key}: ${pair.value}`).join("\n");
  const rawText = normalizeWhitespace(`${title}\n${pairText}\n${bodyText}`);

  const titleParts = parseTitle(title);
  const brandFromField = findValue(pairs, rawText, fieldLookups.brand) ?? titleParts.brand;
  const modelFromField = findValue(pairs, rawText, fieldLookups.model) ?? titleParts.model;
  const versionFromField = findValue(pairs, rawText, fieldLookups.version) ?? titleParts.version;
  const yearFromField = findValue(pairs, rawText, fieldLookups.year);
  const categoryFromField = findValue(pairs, rawText, fieldLookups.category) ?? titleParts.category;

  const candidate: ImportedCarCandidate & {
    rawHtml: string;
    rawText: string;
    parsedPairs: ParsedEntry[];
  } = {
    sourceName: "Carros na Web",
    sourceUrl,
    title,
    brand: brandFromField,
    model: modelFromField,
    version: versionFromField,
    year: yearFromField ? Number(yearFromField.replace(/[^\d]/g, "").slice(0, 4)) || titleParts.year : titleParts.year,
    category: categoryFromField,
    fuel: findValue(pairs, rawText, fieldLookups.fuel),
    power: findValue(pairs, rawText, fieldLookups.power),
    torque: findValue(pairs, rawText, fieldLookups.torque),
    weight: findValue(pairs, rawText, fieldLookups.weight),
    powerToWeight: findValue(pairs, rawText, fieldLookups.powerToWeight),
    zeroToHundred: findValue(pairs, rawText, fieldLookups.zeroToHundred),
    topSpeed: findValue(pairs, rawText, fieldLookups.topSpeed),
    cityConsumption: findValue(pairs, rawText, fieldLookups.cityConsumption),
    roadConsumption: findValue(pairs, rawText, fieldLookups.roadConsumption),
    traction: findValue(pairs, rawText, fieldLookups.traction),
    gearbox: findValue(pairs, rawText, fieldLookups.gearbox),
    frontSuspension: findValue(pairs, rawText, fieldLookups.frontSuspension),
    rearSuspension: findValue(pairs, rawText, fieldLookups.rearSuspension),
    frontBrake: findValue(pairs, rawText, fieldLookups.frontBrake),
    rearBrake: findValue(pairs, rawText, fieldLookups.rearBrake),
    length: findValue(pairs, rawText, fieldLookups.length),
    width: findValue(pairs, rawText, fieldLookups.width),
    height: findValue(pairs, rawText, fieldLookups.height),
    wheelbase: findValue(pairs, rawText, fieldLookups.wheelbase),
    rawHtml: html,
    rawText,
    parsedPairs: pairs,
  };

  return candidate;
}
