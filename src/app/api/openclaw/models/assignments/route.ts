import { NextResponse } from "next/server";

import {
  getAssignmentWorkspaceData,
  updateAgentModelAssignment,
} from "../../../../../lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const workspace = await getAssignmentWorkspaceData();
    return NextResponse.json({ workspace });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load assignment workspace.",
      },
      { status: 502 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const input = (await request.json()) as {
      agentId?: string;
      model?: string | null;
    };
    const workspace = await updateAgentModelAssignment({
      agentId: input.agentId ?? "",
      model: input.model ?? null,
    });
    return NextResponse.json({ workspace });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to save agent model assignment.",
      },
      { status: 400 },
    );
  }
}
