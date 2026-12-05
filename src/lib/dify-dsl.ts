export const DIFY_DOC_EXTRACTION_PROMPT = `You are a precision Financial KYC Document Extraction Agent for an Indian retail lending institution.
Extract structured JSON from the applicant's submitted unstructured documents.
Return ONLY valid JSON (no markdown fences) with these exact keys:
{
  "applicant_name": string,
  "id_number": string (PAN or National ID uppercase),
  "employer_name": string,
  "monthly_income": number (monthly net income in INR; 0 if missing or unverifiable),
  "existing_monthly_emi": number (in INR; 0 if none stated),
  "has_id_proof": boolean,
  "has_income_proof": boolean (false if salary slip / ITR is explicitly missing),
  "has_bank_statement": boolean,
  "extraction_confidence": number (0.0 to 1.0)
}`;

export const DIFY_KYC_PYTHON_CODE = `import json
import re

def main(extracted_text: str, declared_id: str) -> dict:
    # Strip markdown fences if the LLM included any
    cleaned = re.sub(r"^\`\`\`(?:json)?|\\n\`\`\`$", "", extracted_text.strip(), flags=re.IGNORECASE | re.MULTILINE).strip()
    try:
        data = json.loads(cleaned)
    except Exception:
        data = {}

    has_id_proof = bool(data.get("has_id_proof", False))
    has_income_proof = bool(data.get("has_income_proof", False))
    has_bank_statement = bool(data.get("has_bank_statement", False))
    monthly_income = float(data.get("monthly_income") or 0)
    existing_emi = float(data.get("existing_monthly_emi") or 0)
    id_number = str(data.get("id_number") or declared_id or "UNKNOWN").strip().upper()
    applicant_name = str(data.get("applicant_name") or "Applicant").strip()

    missing_items = []
    if not has_id_proof:
        missing_items.append("Government ID Proof (PAN / Aadhaar)")
    if not has_income_proof:
        missing_items.append("Verifiable Income Proof (Salary Slip / ITR)")
    if not has_bank_statement:
        missing_items.append("6-Month Bank Statement")
    if monthly_income <= 0:
        missing_items.append("Positive Monthly Income (> 0)")

    is_kyc_complete = (
        has_id_proof
        and has_income_proof
        and has_bank_statement
        and monthly_income > 0
    )

    return {
        "is_kyc_complete": is_kyc_complete,
        "missing_items_text": ", ".join(missing_items) if missing_items else "None",
        "id_number": id_number,
        "applicant_name": applicant_name,
        "monthly_income": monthly_income,
        "existing_monthly_emi": existing_emi,
        "extracted_json": json.dumps(data)
    }`;

export const DIFY_RISK_ASSESSMENT_PROMPT = `You are a Senior Credit Risk Underwriting LLM Agent.
Calculate the applicant's Debt-to-Income (DTI) ratio by combining existing_monthly_emi and the estimated EMI for requested_amount over tenure_months (approx 11% p.a. reducing balance), divided by monthly_income.
Combine this with the Credit Bureau API response (credit_score, credit_utilization_pct, active_loans_count, past_defaults).

Return ONLY valid JSON with:
{
  "dti_ratio_pct": number,
  "risk_level": "LOW" | "MEDIUM" | "HIGH",
  "recommended_decision": "APPROVE" | "REJECT",
  "max_eligible_amount": number (in INR),
  "underwriting_memo": [
    "Bullet 1: Repayment & DTI analysis",
    "Bullet 2: Credit Bureau & delinquency assessment",
    "Bullet 3: Final underwriting recommendation & safe ceiling"
  ]
}`;

export const DIFY_WORKFLOW_YAML = `app:
  description: "End-to-End 7-Stage AI-Powered Loan Application Processing Pipeline (Zero-Cost Google Gemini + Local Credit Bureau + Human-in-the-Loop Underwriter Approval)"
  icon: "🏦"
  icon_background: "#E0F2FE"
  mode: workflow
  name: "AI Loan Application Processing Pipeline (7-Stage HITL)"
  use_icon_as_answer_icon: false
kind: app
version: "0.5.0"
workflow:
  conversation_variables: []
  environment_variables:
    - id: env_credit_api_base
      name: CREDIT_BUREAU_BASE_URL
      value: "http://host.docker.internal:3000"
      value_type: string
  features:
    file_upload:
      enabled: false
    opening_statement: ""
    retriever_resource:
      enabled: false
    sensitive_word_avoidance:
      enabled: false
    speech_to_text:
      enabled: false
    suggested_questions: []
    suggested_questions_after_answer:
      enabled: false
    text_to_speech:
      enabled: false
  graph:
    edges:
      - id: edge_start_to_extract
        source: node_start
        sourceHandle: source
        target: node_llm_extract
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: start
          targetType: llm
      - id: edge_extract_to_code
        source: node_llm_extract
        sourceHandle: source
        target: node_code_kyc
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: llm
          targetType: code
      - id: edge_code_to_ifelse
        source: node_code_kyc
        sourceHandle: source
        target: node_if_else_kyc
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: code
          targetType: if-else
      - id: edge_ifelse_true_to_http
        source: node_if_else_kyc
        sourceHandle: "true"
        target: node_http_credit
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: if-else
          targetType: http-request
      - id: edge_ifelse_false_to_incomplete_end
        source: node_if_else_kyc
        sourceHandle: "false"
        target: node_end_incomplete_kyc
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: if-else
          targetType: end
      - id: edge_http_to_risk
        source: node_http_credit
        sourceHandle: source
        target: node_llm_risk
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: http-request
          targetType: llm
      - id: edge_risk_to_human
        source: node_llm_risk
        sourceHandle: source
        target: node_human_approval
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: llm
          targetType: human-input
      - id: edge_human_to_notify
        source: node_human_approval
        sourceHandle: source
        target: node_llm_notify
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: human-input
          targetType: llm
      - id: edge_notify_to_end
        source: node_llm_notify
        sourceHandle: source
        target: node_end_decision
        targetHandle: target
        type: custom
        data:
          isInIteration: false
          sourceType: llm
          targetType: end
    nodes:
      # STAGE 1: START (Application Received)
      - id: node_start
        type: custom
        position:
          x: 60
          y: 280
        width: 244
        height: 112
        data:
          type: start
          title: "1. Application Received (Start)"
          desc: "Captures applicant details, INR loan ask, and raw KYC/financial document text."
          selected: false
          variables:
            - variable: applicant_name
              label: "Full Name"
              type: text-input
              required: true
              max_length: 120
            - variable: applicant_email
              label: "Email Address"
              type: text-input
              required: true
              max_length: 120
            - variable: pan_id_number
              label: "PAN / ID Number"
              type: text-input
              required: true
              max_length: 32
            - variable: requested_amount
              label: "Requested Loan Amount (INR)"
              type: number
              required: true
            - variable: tenure_months
              label: "Loan Tenure (Months)"
              type: number
              required: true
            - variable: loan_purpose
              label: "Loan Purpose"
              type: text-input
              required: true
              max_length: 200
            - variable: raw_documents_text
              label: "Raw KYC & Financial Document Text"
              type: paragraph
              required: true

      # STAGE 2: LLM (Document Extraction)
      - id: node_llm_extract
        type: custom
        position:
          x: 360
          y: 280
        width: 244
        height: 98
        data:
          type: llm
          title: "2. Document Extraction (LLM)"
          desc: "Extracts structured applicant financials and document presence booleans."
          selected: false
          model:
            provider: "langgenius/gemini/google"
            name: "gemini-3.8-flash"
            mode: "chat"
            completion_params:
              temperature: 0.1
          prompt_template:
            - role: system
              text: |
                ${DIFY_DOC_EXTRACTION_PROMPT.split("\n").map((l) => "                " + l).join("\n").trim()}
            - role: user
              text: |
                Declared Applicant Name: {{#node_start.applicant_name#}}
                Declared PAN/ID: {{#node_start.pan_id_number#}}

                Raw Document Text:
                {{#node_start.raw_documents_text#}}
          context:
            enabled: false
            variable_selector: []

      # STAGE 3A: CODE (Deterministic KYC Validation)
      - id: node_code_kyc
        type: custom
        position:
          x: 660
          y: 280
        width: 244
        height: 98
        data:
          type: code
          title: "3A. KYC Checklist Parser (Code)"
          desc: "Validates ID proof, income proof, bank statement, and monthly_income > 0."
          selected: false
          code_language: "python3"
          variables:
            - variable: extracted_text
              value_selector: ["node_llm_extract", "text"]
            - variable: declared_id
              value_selector: ["node_start", "pan_id_number"]
          code: |
            ${DIFY_KYC_PYTHON_CODE.split("\n").map((l) => "            " + l).join("\n").trim()}
          outputs:
            is_kyc_complete:
              type: boolean
            missing_items_text:
              type: string
            id_number:
              type: string
            applicant_name:
              type: string
            monthly_income:
              type: number
            existing_monthly_emi:
              type: number
            extracted_json:
              type: string

      # STAGE 3B: IF/ELSE (KYC Completeness Branch)
      - id: node_if_else_kyc
        type: custom
        position:
          x: 960
          y: 280
        width: 244
        height: 126
        data:
          type: if-else
          title: "3B. KYC Completeness Gate (IF/ELSE)"
          desc: "Routes complete KYC to Credit Bureau; incomplete KYC directly to notification."
          selected: false
          cases:
            - case_id: "true"
              logical_operator: "and"
              conditions:
                - id: cond_kyc_complete
                  variable_selector: ["node_code_kyc", "is_kyc_complete"]
                  comparison_operator: "is"
                  value: "true"
                  varType: "boolean"

      # STAGE 3C (ELSE BRANCH): END NODE FOR INCOMPLETE KYC
      - id: node_end_incomplete_kyc
        type: custom
        position:
          x: 1280
          y: 460
        width: 244
        height: 100
        data:
          type: end
          title: "7B. Incomplete KYC Notification (End)"
          desc: "Sends polite missing-document notice and skips credit bureau & underwriting."
          selected: false
          outputs:
            - variable: final_status
              value_selector: ["node_code_kyc", "missing_items_text"]
            - variable: decision_message
              value_selector: ["node_code_kyc", "missing_items_text"]

      # STAGE 4: HTTP REQUEST (Credit Data Retrieval)
      - id: node_http_credit
        type: custom
        position:
          x: 1280
          y: 180
        width: 244
        height: 98
        data:
          type: http-request
          title: "4. Credit Data Retrieval (HTTP)"
          desc: "Calls free internal /api/credit-bureau endpoint using extracted PAN/ID."
          selected: false
          method: "get"
          url: "{{#env.CREDIT_BUREAU_BASE_URL#}}/api/credit-bureau?id={{#node_code_kyc.id_number#}}"
          authorization:
            type: "no-auth"
          headers: "Accept: application/json"
          params: ""
          body:
            type: "none"
            data: []
          timeout:
            connect: 10
            read: 30
            write: 10

      # STAGE 5: LLM (Risk Assessment & Underwriting Memo)
      - id: node_llm_risk
        type: custom
        position:
          x: 1580
          y: 180
        width: 244
        height: 98
        data:
          type: llm
          title: "5. Risk Assessment & Memo (LLM)"
          desc: "Computes DTI ratio, risk level, max eligible INR amount, and 3-bullet memo."
          selected: false
          model:
            provider: "langgenius/gemini/google"
            name: "gemini-3.8-flash"
            mode: "chat"
            completion_params:
              temperature: 0.1
          prompt_template:
            - role: system
              text: |
                ${DIFY_RISK_ASSESSMENT_PROMPT.split("\n").map((l) => "                " + l).join("\n").trim()}
            - role: user
              text: |
                Applicant Name: {{#node_code_kyc.applicant_name#}}
                Extracted KYC JSON: {{#node_code_kyc.extracted_json#}}
                Requested Loan Amount (INR): {{#node_start.requested_amount#}}
                Tenure (Months): {{#node_start.tenure_months#}}
                Loan Purpose: {{#node_start.loan_purpose#}}
                Credit Bureau API JSON Response:
                {{#node_http_credit.body#}}
          context:
            enabled: false
            variable_selector: []

      # STAGE 6: HUMAN INPUT (Human Underwriter Approval)
      - id: node_human_approval
        type: custom
        position:
          x: 1880
          y: 180
        width: 244
        height: 124
        data:
          type: human-input
          title: "6. Human Underwriter Approval"
          desc: "Pauses workflow for human loan officer Approve/Reject decision and notes."
          selected: false
          delivery_method: "webapp"
          form_content: |
            ### Underwriter Review Required
            **Applicant:** {{#node_code_kyc.applicant_name#}} ({{#node_code_kyc.id_number#}})
            **Requested:** INR {{#node_start.requested_amount#}} for {{#node_start.tenure_months#}} months

            **Credit Bureau Response:**
            {{#node_http_credit.body#}}

            **AI Risk Assessment & Memo:**
            {{#node_llm_risk.text#}}
          inputs:
            - variable: underwriter_notes
              label: "Underwriter Notes / Conditions"
              type: text-input
              required: true
              default: "Verified KYC, income capacity, and credit score."
          user_actions:
            - label: "Approve Loan"
              value: "APPROVE"
            - label: "Reject Loan"
              value: "REJECT"

      # STAGE 7A: LLM + END (Applicant Notification Email Generator)
      - id: node_llm_notify
        type: custom
        position:
          x: 2180
          y: 180
        width: 244
        height: 98
        data:
          type: llm
          title: "7A. Compose Decision Email (LLM)"
          desc: "Drafts formal personalized loan decision email in INR."
          selected: false
          model:
            provider: "langgenius/gemini/google"
            name: "gemini-3.5-flash-lite"
            mode: "chat"
            completion_params:
              temperature: 0.2
          prompt_template:
            - role: system
              text: "You are a Bank Communications Officer. Write a polite, formal loan decision email in Indian Rupees (INR) based on the Human Underwriter's decision and notes."
            - role: user
              text: |
                Applicant: {{#node_start.applicant_name#}} ({{#node_start.applicant_email#}})
                Requested Loan: INR {{#node_start.requested_amount#}} for {{#node_start.tenure_months#}} months
                Underwriter Action: {{#node_human_approval.__action_id#}}
                Underwriter Notes: {{#node_human_approval.underwriter_notes#}}
                AI Risk Summary: {{#node_llm_risk.text#}}

      - id: node_end_decision
        type: custom
        position:
          x: 2480
          y: 180
        width: 244
        height: 96
        data:
          type: end
          title: "7B. Applicant Notification (End)"
          desc: "Outputs the final decision email and underwriting summary."
          selected: false
          outputs:
            - variable: notification_email
              value_selector: ["node_llm_notify", "text"]
            - variable: risk_assessment
              value_selector: ["node_llm_risk", "text"]
            - variable: credit_bureau_data
              value_selector: ["node_http_credit", "body"]
    viewport:
      x: 0
      y: 0
      zoom: 0.75
`;
