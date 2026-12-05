import { NextRequest, NextResponse } from "next/server";
import { executePipelineThroughStage6 } from "@/lib/pipeline";
import { getApplicationById, upsertApplication } from "@/lib/store";
import { AIMode } from "@/types/loan";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const app = await getApplicationById(id);
    if (!app) {
      return NextResponse.json({ error: `Application ${id} not found` }, { status: 404 });
    }

    let requestedMode: AIMode = "offline";
    try {
      const body = await req.json();
      if (body?.mode === "gemini" && process.env.GEMINI_API_KEY?.trim()) {
        requestedMode = "gemini";
      } else if (body?.mode === "ollama") {
        requestedMode = "ollama";
      }
    } catch {
      // Optional body
    }

    const updated = await executePipelineThroughStage6(app, requestedMode);
    await upsertApplication(updated);

    return NextResponse.json({ application: updated }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to run pipeline" },
      { status: 500 }
    );
  }
}
