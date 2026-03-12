import { NextResponse } from "next/server";

import { listAgentFiles } from "@/lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  try {
    const files = await listAgentFiles(id);
    return NextResponse.json({ files });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load agent files.",
      },
      { status: 404 },
    );
  }
}
