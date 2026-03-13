import { NextResponse } from "next/server";

import {
  getProvidersOverviewData,
  resolveOpenClawMode,
} from "../../../../lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const providers = await getProvidersOverviewData();
    return NextResponse.json({
      mode: resolveOpenClawMode(),
      providers,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load providers.",
      },
      { status: 502 },
    );
  }
}
