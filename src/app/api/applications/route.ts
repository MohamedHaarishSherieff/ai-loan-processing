import { NextRequest, NextResponse } from "next/server";
import { executePipelineThroughStage6 } from "@/lib/pipeline";
import { readStore, upsertApplication } from "@/lib/store";
import { AIMode, LoanApplication } from "@/types/loan";

function resolveMode(requestedMode?: unknown): AIMode {
  if (requestedMode === "gemini" || requestedMode === "ollama" || requestedMode === "offline") {
    if (requestedMode === "gemini" && !process.env.GEMINI_API_KEY?.trim()) {
      return "offline";
    }
    return requestedMode;
  }
  const envMode = process.env.AI_PROVIDER_MODE?.trim();
  if (envMode === "gemini" && process.env.GEMINI_API_KEY?.trim()) return "gemini";
  if (envMode === "ollama") return "ollama";
  return "offline";
}

export async function GET() {
  try {
    const store = await readStore();
    return NextResponse.json(store, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to read applications" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const full_name = String(body.full_name || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();
    const pan_id_number = String(body.pan_id_number || "").trim().toUpperCase();
    const requested_amount = Number(body.requested_amount);
    const tenure_months = Number(body.tenure_months);
    const loan_purpose = String(body.loan_purpose || "").trim();
    const raw_documents_text = String(body.raw_documents_text || "").trim();

    if (
      !full_name ||
      !email ||
      !pan_id_number ||
      !Number.isFinite(requested_amount) ||
      requested_amount <= 0 ||
      !Number.isFinite(tenure_months) ||
      tenure_months <= 0 ||
      !loan_purpose ||
      !raw_documents_text
    ) {
      return NextResponse.json(
        { error: "All required application fields and raw document text must be provided." },
        { status: 400 }
      );
    }

    const mode = resolveMode(body.mode);
    const now = new Date().toISOString();
    const id = `LN-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const draftApp: LoanApplication = {
      id,
      created_at: now,
      updated_at: now,
      status: "NEWLY_SUBMITTED",
      mode_used: mode,
      full_name,
      email,
      phone: phone || "+91 90000 00000",
      pan_id_number,
      requested_amount,
      tenure_months,
      loan_purpose,
      raw_documents_text,
      pipeline_trace: [],
    };

    const processedApp = body.defer_processing
      ? await upsertApplication({
          ...draftApp,
          pipeline_trace: [
            {
              stage_number: 1,
              stage_key: "application_intake",
              stage_name: "Application Intake",
              dify_node_type: "Start",
              status: "completed",
              execution_ms: 5,
              started_at: now,
              completed_at: now,
              provider_used: "portal-intake",
              input_payload: { full_name, pan_id_number, requested_amount, tenure_months },
              output_payload: { accepted: true, queued_for_ai_pipeline: true },
            },
          ],
        })
      : await upsertApplication(await executePipelineThroughStage6(draftApp, mode));

    return NextResponse.json({ application: processedApp }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process loan application" },
      { status: 500 }
    );
  }
}
