import { NextResponse } from "next/server";

import { getAgentFile, saveAgentFile } from "@/lib/openclaw/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; name: string }> },
) {
  const { id, name } = await context.params;

  try {
    const file = await getAgentFile(id, decodeURIComponent(name));
    return NextResponse.json({ file });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load agent file.",
      },
      { status: 404 },
    );
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string; name: string }> },
) {
  const { id, name } = await context.params;

  try {
    const body = (await request.json()) as { content?: unknown };
    const file = await saveAgentFile(
      id,
      decodeURIComponent(name),
      typeof body.content === "string" ? body.content : "",
    );
    return NextResponse.json({ file });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to save agent file.",
      },
      { status: 400 },
    );
  }
}
