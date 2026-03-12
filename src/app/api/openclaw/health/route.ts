import { NextResponse } from "next/server";

import { getOpenClawHealth } from "@/lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const health = await getOpenClawHealth();
  return NextResponse.json(health, {
    status: health.ok ? 200 : health.configured ? 502 : 500,
  });
}
