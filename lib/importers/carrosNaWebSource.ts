import * as cheerio from "cheerio";
import { normalizeWhitespace } from "@/lib/utils";

const desktopHeaders = {
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "accept-language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
  "sec-ch-ua": '"Chromium";v="125", "Not.A/Brand";v="24", "Google Chrome";v="125"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
  "sec-fetch-dest": "document",
  "sec-fetch-mode": "navigate",
  "sec-fetch-site": "same-origin",
  "upgrade-insecure-requests": "1",
  "cache-control": "no-cache",
  pragma: "no-cache",
} satisfies Record<string, string>;

const mobileHeaders = {
  "user-agent":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
  "sec-ch-ua": '"Mobile Safari";v="17", "Not.A/Brand";v="24"',
  "sec-ch-ua-mobile": "?1",
  "sec-ch-ua-platform": '"iOS"',
  "sec-fetch-dest": "document",
  "sec-fetch-mode": "navigate",
  "sec-fetch-site": "none",
  "upgrade-insecure-requests": "1",
  "cache-control": "no-cache",
  pragma: "no-cache",
} satisfies Record<string, string>;

export interface CarrosNaWebFetchOptions {
  referer?: string;
  cookie?: string | null;
  mobile?: boolean;
}

export interface CarrosNaWebFetchResult {
  html: string;
  status: number;
  finalUrl: string;
  cookie: string | null;
}

export function createCarrosNaWebHeaders(options: CarrosNaWebFetchOptions = {}) {
  const mobile = options.mobile ?? false;
  const headers: Record<string, string> = { ...(mobile ? mobileHeaders : desktopHeaders) };

  if (options.referer) {
    headers.referer = options.referer;
  }

  if (options.cookie) {
    headers.cookie = options.cookie;
  }

  return headers;
}

export async function fetchCarrosNaWebPage(url: string, options: CarrosNaWebFetchOptions = {}): Promise<CarrosNaWebFetchResult> {
  const response = await fetch(url, {
    headers: createCarrosNaWebHeaders({
      ...options,
      mobile: options.mobile ?? new URL(url).pathname.startsWith("/m/"),
    }),
    redirect: "follow",
  });

  const html = await response.text();
  const setCookie = response.headers.get("set-cookie");

  return {
    html,
    status: response.status,
    finalUrl: response.url,
    cookie: setCookie ? setCookie.split(";")[0] ?? null : null,
  };
}

export function isCatalogUrl(url: string | URL) {
  const parsed = typeof url === "string" ? new URL(url) : url;
  return parsed.pathname.toLowerCase().includes("catalogo.asp");
}

export function isDetailUrl(url: string | URL) {
  const parsed = typeof url === "string" ? new URL(url) : url;
  return parsed.pathname.toLowerCase().includes("fichadetalhe.asp");
}

export function extractCatalogDetailUrls(html: string, baseUrl: string) {
  const $ = cheerio.load(html);
  const detailUrls = new Set<string>();

  $('a[href*="fichadetalhe.asp"]').each((_, anchor) => {
    const href = $(anchor).attr("href");
    if (!href) return;

    try {
      const normalizedHref = new URL(href, baseUrl).toString();
      if (normalizedHref.toLowerCase().includes("fichadetalhe.asp?codigo=")) {
        detailUrls.add(normalizedHref);
      }
    } catch {
      // Ignore malformed links.
    }
  });

  return [...detailUrls];
}

export function looksLikePlaceholderDetailPage(html: string) {
  const normalized = normalizeWhitespace(html.toLowerCase());
  if (normalized.includes("ocorreu um erro")) return true;
  if (normalized.includes("preencha o campo com os caracteres")) return true;
  if (normalized.includes("o maior banco de dados de carros da internet")) return true;

  const sectionMarkers = ["motor", "transmiss", "suspens", "freios", "desempenho", "consumo", "autonomia", "dimens", "pneus"];
  const foundMarkers = sectionMarkers.filter((marker) => normalized.includes(marker)).length;

  return foundMarkers < 3;
}
