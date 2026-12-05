import {
  AIMode,
  HumanReviewResult,
  KYCChecklistResult,
  LoanApplication,
  NotificationEmail,
  StageTraceLog,
} from "@/types/loan";
import {
  runDocumentExtraction,
  runNotificationGeneration,
  runRiskAssessment,
} from "./ai-engine";
import { lookupCreditBureau } from "./credit-bureau";

export function evaluateKycChecklist(extracted: {
  has_id_proof: boolean;
  has_income_proof: boolean;
  has_bank_statement: boolean;
  monthly_income: number;
}): KYCChecklistResult {
  const positive_monthly_income = Number(extracted.monthly_income) > 0;
  const checks = {
    has_id_proof: Boolean(extracted.has_id_proof),
    has_income_proof: Boolean(extracted.has_income_proof),
    has_bank_statement: Boolean(extracted.has_bank_statement),
    positive_monthly_income,
  };

  const missing_items: string[] = [];
  if (!checks.has_id_proof) missing_items.push("Government ID Proof (PAN / Aadhaar / Passport)");
  if (!checks.has_income_proof) missing_items.push("Verifiable Income Proof (Latest Salary Slips / ITR)");
  if (!checks.has_bank_statement) missing_items.push("6-Month Bank Account Statement");
  if (!checks.positive_monthly_income) missing_items.push("Positive Verifiable Monthly Income (> ₹0)");

  const is_kyc_complete =
    checks.has_id_proof &&
    checks.has_income_proof &&
    checks.has_bank_statement &&
    checks.positive_monthly_income;

  return {
    is_kyc_complete,
    branch_taken: is_kyc_complete ? "COMPLETE_KYC" : "INCOMPLETE_KYC",
    missing_items,
    checks,
    evaluated_at: new Date().toISOString(),
  };
}

export async function executePipelineThroughStage6(
  app: LoanApplication,
  mode: AIMode
): Promise<LoanApplication> {
  const trace: StageTraceLog[] = [];
  const nowIso = () => new Date().toISOString();

  // STAGE 1: Application Intake (Start Node)
  const s1Start = Date.now();
  const intakePayload = {
    application_id: app.id,
    full_name: app.full_name,
    email: app.email,
    phone: app.phone,
    pan_id_number: app.pan_id_number,
    requested_amount: app.requested_amount,
    tenure_months: app.tenure_months,
    loan_purpose: app.loan_purpose,
    raw_documents_length: app.raw_documents_text.length,
  };
  trace.push({
    stage_number: 1,
    stage_key: "application_intake",
    stage_name: "Application Intake",
    dify_node_type: "Start",
    status: "completed",
    execution_ms: Math.max(4, Date.now() - s1Start + 6),
    started_at: app.created_at,
    completed_at: nowIso(),
    provider_used: "portal-intake",
    input_payload: intakePayload,
    output_payload: {
      accepted: true,
      application_id: app.id,
      queued_at: app.created_at,
    },
  });

  // STAGE 2: Document Extraction (LLM Node)
  const s2Start = Date.now();
  const s2StartIso = nowIso();
  const extraction = await runDocumentExtraction(mode, {
    full_name: app.full_name,
    pan_id_number: app.pan_id_number,
    raw_documents_text: app.raw_documents_text,
  });
  const s2Ms = Math.max(18, Date.now() - s2Start);
  trace.push({
    stage_number: 2,
    stage_key: "document_extraction",
    stage_name: "Document Extraction",
    dify_node_type: "LLM",
    status: "completed",
    execution_ms: s2Ms,
    started_at: s2StartIso,
    completed_at: nowIso(),
    provider_used: extraction.provider_used,
    input_payload: {
      applicant_name: app.full_name,
      pan_id_number: app.pan_id_number,
      raw_documents_preview: app.raw_documents_text.slice(0, 500),
    },
    output_payload: extraction.result as unknown as Record<string, unknown>,
  });

  // STAGE 3: KYC Checklist & Completeness Validation (Code + IF/ELSE Node)
  const s3Start = Date.now();
  const s3StartIso = nowIso();
  const kycResult = evaluateKycChecklist(extraction.result);
  trace.push({
    stage_number: 3,
    stage_key: "kyc_checklist",
    stage_name: "KYC Checklist & Validation",
    dify_node_type: "Code + IF/ELSE",
    status: "completed",
    execution_ms: Math.max(5, Date.now() - s3Start + 4),
    started_at: s3StartIso,
    completed_at: nowIso(),
    provider_used: "deterministic-kyc-validator",
    branch_label: kycResult.branch_taken,
    input_payload: {
      has_id_proof: extraction.result.has_id_proof,
      has_income_proof: extraction.result.has_income_proof,
      has_bank_statement: extraction.result.has_bank_statement,
      monthly_income: extraction.result.monthly_income,
    },
    output_payload: kycResult as unknown as Record<string, unknown>,
  });

  // IF/ELSE Branch: Incomplete KYC -> Skip Stages 4, 5, 6 and send Stage 7 Missing Docs Notification
  if (!kycResult.is_kyc_complete) {
    trace.push(
      {
        stage_number: 4,
        stage_key: "credit_retrieval",
        stage_name: "Credit Data Retrieval",
        dify_node_type: "HTTP Request",
        status: "skipped",
        execution_ms: 0,
        started_at: nowIso(),
        branch_label: "SKIPPED (Incomplete KYC Branch)",
        input_payload: { reason: "KYC incomplete; credit bureau call skipped to save cost." },
        output_payload: null,
      },
      {
        stage_number: 5,
        stage_key: "risk_assessment",
        stage_name: "Risk Assessment & Memo",
        dify_node_type: "LLM",
        status: "skipped",
        execution_ms: 0,
        started_at: nowIso(),
        branch_label: "SKIPPED (Incomplete KYC Branch)",
        input_payload: { reason: "KYC incomplete; risk scoring skipped." },
        output_payload: null,
      },
      {
        stage_number: 6,
        stage_key: "human_approval",
        stage_name: "Human Underwriter Approval",
        dify_node_type: "Human Input",
        status: "skipped",
        execution_ms: 0,
        started_at: nowIso(),
        branch_label: "SKIPPED (Auto-Routed to Applicant Notification)",
        input_payload: { reason: "Auto-rejected at Stage 3 KYC gate." },
        output_payload: null,
      }
    );

    const s7Start = Date.now();
    const s7StartIso = nowIso();
    const notifGen = await runNotificationGeneration(mode, {
      application_id: app.id,
      applicant_name: extraction.result.applicant_name || app.full_name,
      requested_amount: app.requested_amount,
      tenure_months: app.tenure_months,
      loan_purpose: app.loan_purpose,
      kyc: kycResult,
    });

    const notification: NotificationEmail = {
      id: `NTF-${Date.now().toString().slice(-6)}`,
      application_id: app.id,
      to_email: app.email,
      to_name: app.full_name,
      subject: notifGen.subject,
      body: notifGen.body,
      decision_type: "INCOMPLETE_KYC",
      sent_at: nowIso(),
      mode_used: mode,
    };

    trace.push({
      stage_number: 7,
      stage_key: "applicant_notification",
      stage_name: "Applicant Notification",
      dify_node_type: "Output / End",
      status: "completed",
      execution_ms: Math.max(12, Date.now() - s7Start + 8),
      started_at: s7StartIso,
      completed_at: nowIso(),
      provider_used: notifGen.provider_used,
      input_payload: {
        decision_type: "INCOMPLETE_KYC",
        missing_items: kycResult.missing_items,
      },
      output_payload: notification as unknown as Record<string, unknown>,
    });

    return {
      ...app,
      updated_at: nowIso(),
      mode_used: mode,
      status: "REJECTED_INCOMPLETE_KYC",
      extracted_data: extraction.result,
      kyc_result: kycResult,
      notification,
      pipeline_trace: trace,
    };
  }

  // STAGE 4: Credit Data Retrieval (HTTP Request Node)
  const s4Start = Date.now();
  const s4StartIso = nowIso();
  const creditData = lookupCreditBureau(extraction.result.id_number || app.pan_id_number);
  trace.push({
    stage_number: 4,
    stage_key: "credit_retrieval",
    stage_name: "Credit Data Retrieval",
    dify_node_type: "HTTP Request",
    status: "completed",
    execution_ms: Math.max(14, Date.now() - s4Start + 12),
    started_at: s4StartIso,
    completed_at: nowIso(),
    provider_used: `GET ${creditData.endpoint}`,
    input_payload: {
      method: "GET",
      url: creditData.endpoint,
      id_number: creditData.id_number,
    },
    output_payload: creditData as unknown as Record<string, unknown>,
  });

  // STAGE 5: Risk Assessment & Underwriting Memo (LLM Node)
  const s5Start = Date.now();
  const s5StartIso = nowIso();
  const risk = await runRiskAssessment(mode, {
    extracted: extraction.result,
    credit: creditData,
    requested_amount: app.requested_amount,
    tenure_months: app.tenure_months,
    loan_purpose: app.loan_purpose,
  });
  trace.push({
    stage_number: 5,
    stage_key: "risk_assessment",
    stage_name: "Risk Assessment & Memo",
    dify_node_type: "LLM",
    status: "completed",
    execution_ms: Math.max(22, Date.now() - s5Start),
    started_at: s5StartIso,
    completed_at: nowIso(),
    provider_used: risk.provider_used,
    input_payload: {
      monthly_income: extraction.result.monthly_income,
      existing_monthly_emi: extraction.result.existing_monthly_emi,
      requested_amount: app.requested_amount,
      tenure_months: app.tenure_months,
      credit_score: creditData.credit_score,
      credit_utilization_pct: creditData.credit_utilization_pct,
    },
    output_payload: risk.result as unknown as Record<string, unknown>,
  });

  // STAGE 6: Pause at Human Underwriter Approval (Human Input Node)
  trace.push({
    stage_number: 6,
    stage_key: "human_approval",
    stage_name: "Human Underwriter Approval",
    dify_node_type: "Human Input",
    status: "waiting_human",
    execution_ms: 0,
    started_at: nowIso(),
    provider_used: "hitl-underwriter-workbench",
    branch_label:
      risk.result.risk_level === "HIGH"
        ? "PAUSED — HIGH RISK ALERT"
        : "PAUSED — AWAITING OFFICER",
    input_payload: {
      ai_recommendation: risk.result.recommended_decision,
      risk_level: risk.result.risk_level,
      dti_ratio_pct: risk.result.dti_ratio_pct,
      max_eligible_amount: risk.result.max_eligible_amount,
    },
    output_payload: null,
  });

  // STAGE 7: Pending until Stage 6 resumes
  trace.push({
    stage_number: 7,
    stage_key: "applicant_notification",
    stage_name: "Applicant Notification",
    dify_node_type: "Output / End",
    status: "pending",
    execution_ms: 0,
    started_at: nowIso(),
    input_payload: { waiting_for: "Stage 6 Human Underwriter decision" },
    output_payload: null,
  });

  return {
    ...app,
    updated_at: nowIso(),
    mode_used: mode,
    status: risk.result.risk_level === "HIGH" ? "HIGH_RISK_FLAGGED" : "PENDING_HUMAN_APPROVAL",
    extracted_data: extraction.result,
    kyc_result: kycResult,
    credit_data: creditData,
    risk_assessment: risk.result,
    pipeline_trace: trace,
  };
}

export async function completeHumanReview(
  app: LoanApplication,
  reviewInput: {
    decision: "APPROVE" | "REJECT";
    underwriter_notes: string;
    reviewer_name?: string;
    mode: AIMode;
  }
): Promise<LoanApplication> {
  const now = new Date().toISOString();
  const human_review: HumanReviewResult = {
    decision: reviewInput.decision,
    underwriter_notes:
      reviewInput.underwriter_notes.trim() ||
      (reviewInput.decision === "APPROVE"
        ? "Verified documents, credit bureau standing, and repayment capacity. Approved."
        : "Declined following manual underwriting risk review."),
    reviewer_name: reviewInput.reviewer_name?.trim() || "Priya Nair (Lead Underwriter)",
    reviewed_at: now,
  };

  const s7Start = Date.now();
  const notifGen = await runNotificationGeneration(reviewInput.mode, {
    application_id: app.id,
    applicant_name: app.extracted_data?.applicant_name || app.full_name,
    requested_amount: app.requested_amount,
    tenure_months: app.tenure_months,
    loan_purpose: app.loan_purpose,
    kyc: app.kyc_result,
    risk: app.risk_assessment,
    human_review,
  });

  const notification: NotificationEmail = {
    id: `NTF-${Date.now().toString().slice(-6)}`,
    application_id: app.id,
    to_email: app.email,
    to_name: app.full_name,
    subject: notifGen.subject,
    body: notifGen.body,
    decision_type: reviewInput.decision === "APPROVE" ? "APPROVED" : "REJECTED",
    sent_at: now,
    mode_used: reviewInput.mode,
  };

  const updatedTrace = app.pipeline_trace.map((step) => {
    if (step.stage_number === 6) {
      return {
        ...step,
        status: "completed" as const,
        completed_at: now,
        execution_ms: 15,
        branch_label: `HUMAN_${reviewInput.decision}D`,
        output_payload: human_review as unknown as Record<string, unknown>,
      };
    }
    if (step.stage_number === 7) {
      return {
        ...step,
        status: "completed" as const,
        completed_at: now,
        execution_ms: Math.max(14, Date.now() - s7Start + 10),
        provider_used: notifGen.provider_used,
        input_payload: {
          decision: reviewInput.decision,
          to_email: app.email,
          underwriter_notes: human_review.underwriter_notes,
        },
        output_payload: notification as unknown as Record<string, unknown>,
      };
    }
    return step;
  });

  return {
    ...app,
    updated_at: now,
    status: reviewInput.decision === "APPROVE" ? "APPROVED" : "REJECTED",
    human_review,
    notification,
    pipeline_trace: updatedTrace,
  };
}
