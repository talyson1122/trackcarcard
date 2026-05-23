import { NextResponse } from "next/server";
import { importCarsByUrls } from "@/lib/importers/carrosNaWebImporter";
import { importUrlsSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = importUrlsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload invalido.", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const results = await importCarsByUrls(parsed.data.urls, parsed.data.delayMs);
    return NextResponse.json({ results });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Falha inesperada na importacao.",
      },
      { status: 500 },
    );
  }
}
