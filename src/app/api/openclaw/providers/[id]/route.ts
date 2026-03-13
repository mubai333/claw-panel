import { NextResponse } from "next/server";

import { updateProviderConfig } from "../../../../../lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const input = (await request.json()) as Record<string, unknown>;
    const provider = await updateProviderConfig(id, input);
    return NextResponse.json({ provider });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to save provider.",
      },
      { status: 400 },
    );
  }
}
