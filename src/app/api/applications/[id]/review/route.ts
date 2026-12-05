import { NextRequest, NextResponse } from "next/server";
import { completeHumanReview } from "@/lib/pipeline";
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

    if (app.status !== "PENDING_HUMAN_APPROVAL" && app.status !== "HIGH_RISK_FLAGGED") {
      return NextResponse.json(
        { error: `Application ${id} is in state ${app.status} and is not awaiting human underwriter approval.` },
        { status: 400 }
      );
    }

    const body = await req.json();
    const decision = body?.decision;
    if (decision !== "APPROVE" && decision !== "REJECT") {
      return NextResponse.json(
        { error: "decision must be either 'APPROVE' or 'REJECT'" },
        { status: 400 }
      );
    }

    const mode: AIMode =
      body?.mode === "gemini" && process.env.GEMINI_API_KEY?.trim()
        ? "gemini"
        : body?.mode === "ollama"
        ? "ollama"
        : "offline";

    const updated = await completeHumanReview(app, {
      decision,
      underwriter_notes: String(body?.underwriter_notes || ""),
      reviewer_name: body?.reviewer_name ? String(body.reviewer_name) : undefined,
      mode,
    });

    await upsertApplication(updated);
    return NextResponse.json({ application: updated }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to record underwriter decision" },
      { status: 500 }
    );
  }
}
