import { NextResponse } from "next/server";

import {
  getModelsOverviewData,
  resolveOpenClawMode,
} from "../../../../lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const overview = await getModelsOverviewData();
    return NextResponse.json({
      mode: resolveOpenClawMode(),
      overview,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load models.",
      },
      { status: 502 },
    );
  }
}
