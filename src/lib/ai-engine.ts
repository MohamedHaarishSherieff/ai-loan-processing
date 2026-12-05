import {
  AIMode,
  CreditBureauResult,
  DocumentExtractionResult,
  HumanReviewResult,
  KYCChecklistResult,
  RiskAssessmentResult,
} from "@/types/loan";

export function formatINR(amount: number): string {
  if (!Number.isFinite(amount)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function calculateMonthlyEMI(
  principal: number,
  annualRatePct: number,
  tenureMonths: number
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return Math.round(principal / tenureMonths);
  const factor = Math.pow(1 + r, tenureMonths);
  return Math.round((principal * r * factor) / (factor - 1));
}

function parseIndianNumber(raw: string): number {
  const cleaned = raw.replace(/,/g, "").trim();
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.round(num) : 0;
}

export function extractDocumentDataOffline(input: {
  full_name: string;
  pan_id_number: string;
  raw_documents_text: string;
}): DocumentExtractionResult {
  const text = input.raw_documents_text || "";
  const lower = text.toLowerCase();

  // Extract PAN / ID
  const panMatch = text.match(/\b([A-Z]{5}[0-9]{4}[A-Z])\b/);
  const id_number = panMatch ? panMatch[1] : input.pan_id_number.trim().toUpperCase();

  // Extract Name
  const nameMatch = text.match(/(?:Applicant\s*Name|Account\s*Holder|Name)\s*:\s*([A-Za-z][A-Za-z\s.]{2,45})/i);
  const applicant_name = nameMatch
    ? nameMatch[1].split(/\r?\n|\|/)[0].trim()
    : input.full_name.trim();

  // Extract Employer
  const employerMatch = text.match(
    /(?:Employer|Company|Organization|Employer\s*Name)\s*:\s*([^\r\n|]+)/i
  );
  const employer_name = employerMatch
    ? employerMatch[1].replace(/\(.*?\)/g, "").trim()
    : lower.includes("freelance") || lower.includes("self-employed")
    ? "Self-Employed / Independent"
    : "Not Specified in Docs";

  // Check negative mentions first for income proof
  const explicitlyMissingSalary =
    /no\s+(?:formal\s+)?salary\s*slip|missing\s+salary\s*slip|salary\s*slip\s*(?:not\s+attached|missing|unavailable)|no\s+income\s+proof/i.test(
      text
    );

  // Extract Monthly Income (prefer Net Monthly Take-Home / Monthly Net Income over Gross)
  const netIncomePatterns = [
    /(?:Net\s*Monthly\s*(?:Take-Home\s*)?Income|Monthly\s*Net\s*Income|Net\s*Salary|Take-Home\s*Salary|Monthly\s*Income)\s*[:\-]?\s*(?:₹|INR|Rs\.?)?\s*([\d,]{4,10})/i,
    /(?:Gross\s*Monthly\s*Salary|Monthly\s*Salary|Salary\s*Credits?\s*:\s*Consistent)\s*(?:₹|INR|Rs\.?)?\s*([\d,]{4,10})/i,
  ];
  let monthly_income = 0;
  for (const regex of netIncomePatterns) {
    const m = text.match(regex);
    if (m && m[1]) {
      monthly_income = parseIndianNumber(m[1]);
      if (monthly_income > 0) break;
    }
  }
  if (explicitlyMissingSalary && !/salary\s*slip\s*\(/i.test(text)) {
    monthly_income = 0;
  }

  // Extract Existing Monthly EMI
  const emiPatterns = [
    /(?:Existing\s*(?:Monthly\s*)?(?:Salary\s*Deductions\s*\/\s*)?EMI(?:\s*Obligations)?|Current\s*EMI|Monthly\s*EMI)\s*[:\-]?\s*(?:₹|INR|Rs\.?)?\s*([\d,]{3,9})/i,
  ];
  let existing_monthly_emi = 0;
  for (const regex of emiPatterns) {
    const m = text.match(regex);
    if (m && m[1]) {
      existing_monthly_emi = parseIndianNumber(m[1]);
      break;
    }
  }

  const has_id_proof =
    /(?:pan\s*card|permanent\s*account\s*number|pan\s*number|pan\s*:|aadhaar|passport|government\s*id|voter\s*id|driving\s*licen[cs]e)/i.test(
      text
    ) && !/no\s+id\s+proof|missing\s+id/i.test(text);

  const has_income_proof =
    !explicitlyMissingSalary &&
    /(?:salary\s*slip|payslip|pay\s*slip|form\s*16|itr|income\s*tax\s*return|salary\s*certificate|employer.*gross\s*monthly\s*salary)/i.test(
      text
    ) &&
    monthly_income > 0;

  const has_bank_statement =
    /(?:bank\s*statement|account\s*statement|statement\s*period|average\s*(?:monthly\s*)?balance|hdfc\s*bank|icici\s*bank|sbi|axis\s*bank|kotak)/i.test(
      text
    ) && !/missing\s+bank\s+statement|no\s+bank\s+statement/i.test(text);

  const signalsFound = [
    Boolean(applicant_name),
    Boolean(id_number),
    has_id_proof,
    has_income_proof,
    has_bank_statement,
    monthly_income > 0,
  ].filter(Boolean).length;

  const extraction_confidence = Number((0.72 + (signalsFound / 6) * 0.25).toFixed(2));

  return {
    applicant_name,
    id_number,
    employer_name,
    monthly_income,
    existing_monthly_emi,
    has_id_proof,
    has_income_proof,
    has_bank_statement,
    extraction_confidence,
    extraction_notes: explicitlyMissingSalary
      ? "Detected missing salary slip / verifiable income proof in submitted text."
      : "Structured KYC & financial fields extracted cleanly.",
  };
}

export function assessRiskOffline(params: {
  extracted: DocumentExtractionResult;
  credit: CreditBureauResult;
  requested_amount: number;
  tenure_months: number;
  loan_purpose: string;
}): RiskAssessmentResult {
  const { extracted, credit, requested_amount, tenure_months, loan_purpose } = params;
  const income = Math.max(extracted.monthly_income, 1);

  const baseRate =
    credit.credit_score >= 750 ? 10.5 : credit.credit_score >= 680 ? 12.25 : 15.25;
  const proposed_emi = calculateMonthlyEMI(requested_amount, baseRate, tenure_months);
  const total_monthly_obligations = extracted.existing_monthly_emi + proposed_emi;
  const dti_ratio_pct = Number(((total_monthly_obligations / income) * 100).toFixed(1));

  // Max eligible loan based on 50% DTI cap
  const maxAllowedTotalObligation = income * 0.5;
  const availableEmiCapacity = Math.max(0, maxAllowedTotalObligation - extracted.existing_monthly_emi);
  const r = baseRate / 100 / 12;
  const factor = Math.pow(1 + r, tenure_months);
  const max_eligible_amount =
    availableEmiCapacity > 0 && factor > 1
      ? Math.round((availableEmiCapacity * (factor - 1)) / (r * factor) / 5000) * 5000
      : 0;

  let risk_level: "LOW" | "MEDIUM" | "HIGH" = "LOW";
  if (
    credit.credit_score < 620 ||
    credit.past_defaults ||
    dti_ratio_pct > 55 ||
    credit.credit_utilization_pct > 75
  ) {
    risk_level = "HIGH";
  } else if (
    credit.credit_score < 710 ||
    dti_ratio_pct > 40 ||
    credit.credit_utilization_pct > 45 ||
    credit.active_loans_count >= 3
  ) {
    risk_level = "MEDIUM";
  }

  const recommended_decision: "APPROVE" | "REJECT" =
    risk_level === "HIGH" || dti_ratio_pct > 55 || credit.past_defaults ? "REJECT" : "APPROVE";

  const bullet1 = `Repayment & DTI Capacity: Net monthly income of ${formatINR(
    extracted.monthly_income
  )} with ${formatINR(extracted.existing_monthly_emi)} existing EMIs plus proposed EMI of ${formatINR(
    proposed_emi
  )} yields a ${dti_ratio_pct}% Debt-to-Income ratio (policy threshold: ≤50%).`;

  const bullet2 = `Credit Bureau Profile: PAN ${credit.id_number} returned score ${
    credit.credit_score
  }/850 (${credit.bureau_status}), ${credit.credit_utilization_pct}% credit utilization, ${
    credit.active_loans_count
  } active tradeline(s), and ${
    credit.past_defaults ? "past delinquency/default flag(s) detected" : "zero past defaults"
  }.`;

  const bullet3 =
    recommended_decision === "APPROVE"
      ? `Underwriting Recommendation: ${risk_level} risk for ${formatINR(
          requested_amount
        )} (${loan_purpose}, ${tenure_months}m @ ${baseRate}% p.a.). Eligible ceiling is ${formatINR(
          max_eligible_amount
        )}; recommended for human underwriter approval.`
      : `Underwriting Recommendation: ${risk_level} risk alert for ${formatINR(
          requested_amount
        )} (${loan_purpose}). Requested amount exceeds safe affordability ceiling (${formatINR(
          max_eligible_amount
        )}); recommended for rejection or steep downsizing.`;

  return {
    dti_ratio_pct,
    proposed_emi,
    total_monthly_obligations,
    risk_level,
    recommended_decision,
    max_eligible_amount,
    underwriting_memo: [bullet1, bullet2, bullet3],
    suggested_interest_rate_pct: baseRate,
  };
}

export function generateNotificationOffline(params: {
  application_id: string;
  applicant_name: string;
  requested_amount: number;
  tenure_months: number;
  loan_purpose: string;
  kyc?: KYCChecklistResult;
  risk?: RiskAssessmentResult;
  human_review?: HumanReviewResult;
}): {
  subject: string;
  body: string;
  decision_type: "APPROVED" | "REJECTED" | "INCOMPLETE_KYC";
} {
  const {
    application_id,
    applicant_name,
    requested_amount,
    tenure_months,
    loan_purpose,
    kyc,
    risk,
    human_review,
  } = params;

  if (kyc && !kyc.is_kyc_complete) {
    const missingList = kyc.missing_items.map((item, i) => `  ${i + 1}. ${item}`).join("\n");
    return {
      decision_type: "INCOMPLETE_KYC",
      subject: `[Action Required] Incomplete KYC Documents — Loan Application ${application_id}`,
      body: `Dear ${applicant_name},

Thank you for submitting your loan application (${application_id}) for ${formatINR(
        requested_amount
      )} towards ${loan_purpose}.

During our automated Stage 3 KYC & Completeness Verification, we could not proceed to credit underwriting because the following mandatory document(s) or income details were missing or unverifiable:

${missingList}

Next Steps:
Please re-submit your application with complete, legible copies of your Government ID (PAN/Aadhaar), latest 3-month Salary Slips (or ITR), and 6-month Bank Statement.

Warm regards,
FinFlow AI Automated Underwriting Desk`,
    };
  }

  if (human_review?.decision === "APPROVE") {
    const rate = risk?.suggested_interest_rate_pct ?? 10.75;
    const emi = risk?.proposed_emi ?? calculateMonthlyEMI(requested_amount, rate, tenure_months);
    return {
      decision_type: "APPROVED",
      subject: `Loan Approved! Sanction Letter for Application ${application_id}`,
      body: `Dear ${applicant_name},

Congratulations! Following AI risk assessment and final human underwriter review, your loan application (${application_id}) has been APPROVED.

Sanctioned Loan Terms:
• Sanctioned Amount: ${formatINR(requested_amount)}
• Loan Purpose: ${loan_purpose}
• Tenure: ${tenure_months} Months
• Interest Rate: ${rate}% p.a. (Reducing Balance)
• Estimated Monthly EMI: ${formatINR(emi)}

Underwriter Remarks:
"${human_review.underwriter_notes || "All KYC, income, and credit bureau checks verified satisfactorily."}"

Disbursement will be initiated to your verified bank account within 24 business hours upon e-mandate confirmation.

Warm regards,
${human_review.reviewer_name || "Senior Credit Underwriter"}
FinFlow AI Underwriting Team`,
    };
  }

  const notes =
    human_review?.underwriter_notes ||
    "Risk indicators (Debt-to-Income ratio and/or credit bureau score) do not meet current lending policy thresholds.";

  return {
    decision_type: "REJECTED",
    subject: `Update on Your Loan Application ${application_id}`,
    body: `Dear ${applicant_name},

Thank you for applying for a loan of ${formatINR(requested_amount)} (${loan_purpose}) under Reference ID ${application_id}.

After careful automated risk evaluation and human underwriter review, we regret to inform you that we are unable to approve your application at this time.

Primary Reason(s):
• ${notes}
${
  risk
    ? `• Evaluated Debt-to-Income (DTI) Ratio: ${risk.dti_ratio_pct}% | Estimated Eligible Limit: ${formatINR(
        risk.max_eligible_amount
      )}`
    : ""
}

You may re-apply after 90 days or consider applying for an amount within your eligible limit (${
      risk ? formatINR(risk.max_eligible_amount) : "as per income capacity"
    }).

Sincerely,
${human_review?.reviewer_name || "Senior Credit Underwriter"}
FinFlow AI Underwriting Team`,
  };
}

// ---------- LIVE FREE API CALLERS (Google Gemini Free Tier & Local Ollama) ----------

async function callGeminiJSON<T>(prompt: string, systemInstruction: string): Promise<{ data: T; modelUsed: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in .env");
  }

  const primaryModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.5-flash-lite";
  const modelsToTry = Array.from(new Set([primaryModel, fallbackModel, "gemini-2.5-flash"]));

  let lastError = "Unknown Gemini error";
  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        lastError = `${model}: HTTP ${res.status} - ${errText.slice(0, 200)}`;
        continue;
      }

      const json = await res.json();
      const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = `${model}: Empty response text`;
        continue;
      }

      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      return { data: JSON.parse(cleaned) as T, modelUsed: `gemini:${model}` };
    } catch (err) {
      lastError = `${model}: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  throw new Error(lastError);
}

async function callOllamaJSON<T>(prompt: string, systemInstruction: string): Promise<{ data: T; modelUsed: string }> {
  const baseUrl = (process.env.OLLAMA_BASE_URL?.trim() || "http://localhost:11434").replace(/\/$/, "");
  const model = process.env.OLLAMA_MODEL?.trim() || "llama3.2";

  const res = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      system: systemInstruction,
      prompt,
      format: "json",
      stream: false,
      options: { temperature: 0.1 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Ollama HTTP ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  const rawText = json?.response;
  if (!rawText) {
    throw new Error("Ollama returned empty response");
  }
  const cleaned = String(rawText).replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return { data: JSON.parse(cleaned) as T, modelUsed: `ollama:${model}` };
}

export const DOCUMENT_EXTRACTION_SYSTEM_PROMPT = `You are a precision Financial KYC Document Extraction Agent for an Indian retail lending institution.
Extract structured JSON from the applicant's submitted unstructured documents.
Return ONLY valid JSON matching this exact schema:
{
  "applicant_name": string,
  "id_number": string,
  "employer_name": string,
  "monthly_income": number (monthly net income in INR; 0 if missing or unverifiable),
  "existing_monthly_emi": number (in INR; 0 if none stated),
  "has_id_proof": boolean,
  "has_income_proof": boolean (false if salary slip / ITR is explicitly missing or unverifiable),
  "has_bank_statement": boolean,
  "extraction_confidence": number (0.0 to 1.0),
  "extraction_notes": string
}`;

export const RISK_ASSESSMENT_SYSTEM_PROMPT = `You are a Senior Credit Risk Underwriting LLM Agent.
Given the extracted applicant financials, requested loan details (in INR), and credit bureau report, compute Debt-to-Income (DTI) and produce a structured underwriting assessment.
Return ONLY valid JSON matching this exact schema:
{
  "dti_ratio_pct": number,
  "proposed_emi": number,
  "total_monthly_obligations": number,
  "risk_level": "LOW" | "MEDIUM" | "HIGH",
  "recommended_decision": "APPROVE" | "REJECT",
  "max_eligible_amount": number,
  "suggested_interest_rate_pct": number,
  "underwriting_memo": [string, string, string] (exactly 3 concise data-backed bullet points)
}`;

export async function runDocumentExtraction(
  mode: AIMode,
  input: { full_name: string; pan_id_number: string; raw_documents_text: string }
): Promise<{ result: DocumentExtractionResult; provider_used: string }> {
  if (mode === "offline") {
    return {
      result: extractDocumentDataOffline(input),
      provider_used: "offline-deterministic-parser",
    };
  }

  const userPrompt = `Declared Applicant Name: ${input.full_name}
Declared PAN/ID: ${input.pan_id_number}

Raw Unstructured Document Text:
"""
${input.raw_documents_text}
"""`;

  try {
    const response =
      mode === "gemini"
        ? await callGeminiJSON<DocumentExtractionResult>(userPrompt, DOCUMENT_EXTRACTION_SYSTEM_PROMPT)
        : await callOllamaJSON<DocumentExtractionResult>(userPrompt, DOCUMENT_EXTRACTION_SYSTEM_PROMPT);

    const d = response.data;
    return {
      result: {
        applicant_name: d.applicant_name || input.full_name,
        id_number: (d.id_number || input.pan_id_number).toUpperCase(),
        employer_name: d.employer_name || "Not Specified",
        monthly_income: Number(d.monthly_income) || 0,
        existing_monthly_emi: Number(d.existing_monthly_emi) || 0,
        has_id_proof: Boolean(d.has_id_proof),
        has_income_proof: Boolean(d.has_income_proof),
        has_bank_statement: Boolean(d.has_bank_statement),
        extraction_confidence: Math.min(1, Math.max(0, Number(d.extraction_confidence) || 0.9)),
        extraction_notes: d.extraction_notes || "Extracted via Live LLM",
      },
      provider_used: response.modelUsed,
    };
  } catch (err) {
    const fallback = extractDocumentDataOffline(input);
    return {
      result: {
        ...fallback,
        extraction_notes: `Live ${mode} fallback (${err instanceof Error ? err.message : "unavailable"}) -> Offline Parser used`,
      },
      provider_used: `offline-fallback (${mode} unavailable)`,
    };
  }
}

export async function runRiskAssessment(
  mode: AIMode,
  params: {
    extracted: DocumentExtractionResult;
    credit: CreditBureauResult;
    requested_amount: number;
    tenure_months: number;
    loan_purpose: string;
  }
): Promise<{ result: RiskAssessmentResult; provider_used: string }> {
  if (mode === "offline") {
    return {
      result: assessRiskOffline(params),
      provider_used: "offline-risk-engine",
    };
  }

  const baseline = assessRiskOffline(params);
  const userPrompt = `Applicant Extracted Data: ${JSON.stringify(params.extracted)}
Requested Loan: INR ${params.requested_amount} for ${params.tenure_months} months (${params.loan_purpose})
Credit Bureau Data: ${JSON.stringify(params.credit)}
Baseline Deterministic Metrics (for reference): Proposed EMI ~ INR ${baseline.proposed_emi}, DTI ~ ${baseline.dti_ratio_pct}%`;

  try {
    const response =
      mode === "gemini"
        ? await callGeminiJSON<RiskAssessmentResult>(userPrompt, RISK_ASSESSMENT_SYSTEM_PROMPT)
        : await callOllamaJSON<RiskAssessmentResult>(userPrompt, RISK_ASSESSMENT_SYSTEM_PROMPT);

    const d = response.data;
    const bullets = Array.isArray(d.underwriting_memo) && d.underwriting_memo.length >= 3
      ? ([String(d.underwriting_memo[0]), String(d.underwriting_memo[1]), String(d.underwriting_memo[2])] as [string, string, string])
      : baseline.underwriting_memo;

    return {
      result: {
        dti_ratio_pct: Number(d.dti_ratio_pct) || baseline.dti_ratio_pct,
        proposed_emi: Number(d.proposed_emi) || baseline.proposed_emi,
        total_monthly_obligations: Number(d.total_monthly_obligations) || baseline.total_monthly_obligations,
        risk_level: d.risk_level === "LOW" || d.risk_level === "MEDIUM" || d.risk_level === "HIGH" ? d.risk_level : baseline.risk_level,
        recommended_decision: d.recommended_decision === "APPROVE" || d.recommended_decision === "REJECT" ? d.recommended_decision : baseline.recommended_decision,
        max_eligible_amount: Number(d.max_eligible_amount) || baseline.max_eligible_amount,
        suggested_interest_rate_pct: Number(d.suggested_interest_rate_pct) || baseline.suggested_interest_rate_pct,
        underwriting_memo: bullets,
      },
      provider_used: response.modelUsed,
    };
  } catch {
    return {
      result: baseline,
      provider_used: `offline-fallback (${mode} unavailable)`,
    };
  }
}

export async function runNotificationGeneration(
  mode: AIMode,
  params: {
    application_id: string;
    applicant_name: string;
    requested_amount: number;
    tenure_months: number;
    loan_purpose: string;
    kyc?: KYCChecklistResult;
    risk?: RiskAssessmentResult;
    human_review?: HumanReviewResult;
  }
): Promise<{
  subject: string;
  body: string;
  decision_type: "APPROVED" | "REJECTED" | "INCOMPLETE_KYC";
  provider_used: string;
}> {
  const offline = generateNotificationOffline(params);
  if (mode === "offline") {
    return { ...offline, provider_used: "offline-template-generator" };
  }

  const systemPrompt = `You are a Bank Applicant Communications Officer. Write a clear, polite, professional email notification in Indian Rupee (₹) formatting.
Return ONLY valid JSON: { "subject": string, "body": string }`;

  const userPrompt = `Decision Type: ${offline.decision_type}
Application ID: ${params.application_id}
Applicant: ${params.applicant_name}
Loan Amount: INR ${params.requested_amount}, Tenure: ${params.tenure_months} months, Purpose: ${params.loan_purpose}
KYC Result: ${JSON.stringify(params.kyc ?? null)}
Risk Summary: ${JSON.stringify(params.risk ?? null)}
Human Underwriter Decision: ${JSON.stringify(params.human_review ?? null)}`;

  try {
    const response =
      mode === "gemini"
        ? await callGeminiJSON<{ subject: string; body: string }>(userPrompt, systemPrompt)
        : await callOllamaJSON<{ subject: string; body: string }>(userPrompt, systemPrompt);

    if (response.data?.subject && response.data?.body) {
      return {
        subject: response.data.subject,
        body: response.data.body,
        decision_type: offline.decision_type,
        provider_used: response.modelUsed,
      };
    }
  } catch {
    // Fallback cleanly to deterministic template
  }

  return { ...offline, provider_used: `offline-fallback (${mode} unavailable)` };
}
