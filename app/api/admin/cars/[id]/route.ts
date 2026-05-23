import { NextResponse } from "next/server";
import { updateCarReview } from "@/lib/repositories/cars";
import { reviewUpdateSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{
    id: string;
  }>;
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const body = await request.json();
    const parsed = reviewUpdateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Payload de revisao invalido.", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const car = await updateCarReview(id, parsed.data);
    return NextResponse.json({ car });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Falha ao atualizar o carro.",
      },
      { status: 500 },
    );
  }
}
