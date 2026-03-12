import { NextResponse } from "next/server";

import { updateAgentConfig } from "@/lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const input = (await request.json()) as Record<string, unknown>;
    const detail = await updateAgentConfig(id, input);
    return NextResponse.json({ detail });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update agent config.",
      },
      { status: 400 },
    );
  }
}
