export type ApplicationStatus =
  | "NEWLY_SUBMITTED"
  | "PENDING_HUMAN_APPROVAL"
  | "HIGH_RISK_FLAGGED"
  | "APPROVED"
  | "REJECTED"
  | "REJECTED_INCOMPLETE_KYC";

export type AIMode = "offline" | "gemini" | "ollama";

export type StageStatus =
  | "completed"
  | "waiting_human"
  | "skipped"
  | "failed"
  | "pending";

export interface DocumentExtractionResult {
  applicant_name: string;
  id_number: string;
  employer_name: string;
  monthly_income: number;
  existing_monthly_emi: number;
  has_id_proof: boolean;
  has_income_proof: boolean;
  has_bank_statement: boolean;
  extraction_confidence: number;
  extraction_notes?: string;
}

export interface KYCChecklistResult {
  is_kyc_complete: boolean;
  branch_taken: "COMPLETE_KYC" | "INCOMPLETE_KYC";
  missing_items: string[];
  checks: {
    has_id_proof: boolean;
    has_income_proof: boolean;
    has_bank_statement: boolean;
    positive_monthly_income: boolean;
  };
  evaluated_at: string;
}

export interface CreditBureauResult {
  id_number: string;
  credit_score: number;
  credit_utilization_pct: number;
  active_loans_count: number;
  past_defaults: boolean;
  bureau_status: string;
  fetched_at: string;
  endpoint: string;
}

export interface RiskAssessmentResult {
  dti_ratio_pct: number;
  proposed_emi: number;
  total_monthly_obligations: number;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  recommended_decision: "APPROVE" | "REJECT";
  max_eligible_amount: number;
  underwriting_memo: [string, string, string];
  suggested_interest_rate_pct: number;
}

export interface HumanReviewResult {
  decision: "APPROVE" | "REJECT";
  underwriter_notes: string;
  reviewer_name: string;
  reviewed_at: string;
}

export interface NotificationEmail {
  id: string;
  application_id: string;
  to_email: string;
  to_name: string;
  subject: string;
  body: string;
  decision_type: "APPROVED" | "REJECTED" | "INCOMPLETE_KYC";
  sent_at: string;
  mode_used: AIMode;
}

export interface StageTraceLog {
  stage_number: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  stage_key:
    | "application_intake"
    | "document_extraction"
    | "kyc_checklist"
    | "credit_retrieval"
    | "risk_assessment"
    | "human_approval"
    | "applicant_notification";
  stage_name: string;
  dify_node_type:
    | "Start"
    | "LLM"
    | "Code + IF/ELSE"
    | "HTTP Request"
    | "Human Input"
    | "Output / End";
  status: StageStatus;
  execution_ms: number;
  started_at: string;
  completed_at?: string;
  provider_used?: string;
  input_payload: Record<string, unknown>;
  output_payload: Record<string, unknown> | null;
  branch_label?: string;
}

export interface LoanApplication {
  id: string;
  created_at: string;
  updated_at: string;
  status: ApplicationStatus;
  mode_used: AIMode;

  // Stage 1: Applicant Input
  full_name: string;
  email: string;
  phone: string;
  pan_id_number: string;
  requested_amount: number;
  tenure_months: number;
  loan_purpose: string;
  raw_documents_text: string;

  // Stage 2-7 Outputs
  extracted_data?: DocumentExtractionResult;
  kyc_result?: KYCChecklistResult;
  credit_data?: CreditBureauResult;
  risk_assessment?: RiskAssessmentResult;
  human_review?: HumanReviewResult;
  notification?: NotificationEmail;

  // Full 7-stage execution trace
  pipeline_trace: StageTraceLog[];
}

export interface LoanStoreData {
  applications: LoanApplication[];
  notifications: NotificationEmail[];
}

export interface SystemConfigStatus {
  active_mode: AIMode;
  has_gemini_key: boolean;
  gemini_model: string;
  gemini_fallback_model: string;
  ollama_base_url: string;
  ollama_model: string;
  ollama_reachable: boolean;
}
