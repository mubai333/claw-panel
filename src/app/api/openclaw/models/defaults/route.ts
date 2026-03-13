import { NextResponse } from "next/server";

import {
  getDefaultPolicyWorkspaceData,
  updateDefaultModelPolicy,
} from "../../../../../lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const workspace = await getDefaultPolicyWorkspaceData();
    return NextResponse.json({ workspace });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load default policy workspace.",
      },
      { status: 502 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const input = (await request.json()) as {
      primary?: string | null;
      fallbacks?: string[];
    };
    const workspace = await updateDefaultModelPolicy({
      primary: input.primary ?? null,
      fallbacks: Array.isArray(input.fallbacks) ? input.fallbacks : [],
    });
    return NextResponse.json({ workspace });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to save default model policy.",
      },
      { status: 400 },
    );
  }
}
