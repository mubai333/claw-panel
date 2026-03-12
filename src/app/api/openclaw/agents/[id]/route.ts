import { NextResponse } from "next/server";

import { getAgentDetail, resolveOpenClawMode } from "@/lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const detail = await getAgentDetail(id);
    return NextResponse.json({
      mode: resolveOpenClawMode(),
      detail,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load agent detail.",
      },
      { status: 404 },
    );
  }
}
