import { NextResponse } from "next/server";

import { listAgents, resolveOpenClawMode } from "@/lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const agents = await listAgents();
    return NextResponse.json({
      mode: resolveOpenClawMode(),
      agents,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load agents.",
      },
      { status: 502 },
    );
  }
}
