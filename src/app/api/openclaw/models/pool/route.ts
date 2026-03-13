import { NextResponse } from "next/server";

import {
  getModelPoolWorkspaceData,
  updateModelPoolSelection,
} from "../../../../../lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const workspace = await getModelPoolWorkspaceData();
    return NextResponse.json({ workspace });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to load model pool workspace.",
      },
      { status: 502 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const input = (await request.json()) as {
      modelId?: string;
      selected?: boolean;
    };
    const workspace = await updateModelPoolSelection({
      modelId: input.modelId ?? "",
      selected: Boolean(input.selected),
    });
    return NextResponse.json({ workspace });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to update model pool selection.",
      },
      { status: 400 },
    );
  }
}
