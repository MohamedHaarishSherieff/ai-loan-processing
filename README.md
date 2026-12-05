# FinFlow AI — Loan Application Processing Platform

An end-to-end **7-Stage AI-Powered Loan Application Processing System** built with **Next.js (App Router), TypeScript, and Tailwind CSS**, paired with an import-ready **Dify Studio Workflow DSL** ([dify/loan-processing-dify-workflow.yml](dify/loan-processing-dify-workflow.yml)).

## 7-Stage Underwriting Pipeline & Dify Node Mapping

| Stage | Pipeline Step | Dify Studio Node | Implementation |
| --- | --- | --- | --- |
| **1** | Application Received | `Start` | `POST /api/applications` & Applicant Portal |
| **2** | Document Extraction | `LLM` (`gemini-3.8-flash`) | Extracts structured JSON (`applicant_name`, `id_number`, `employer_name`, `monthly_income`, `existing_monthly_emi`, `has_id_proof`, `has_income_proof`, `has_bank_statement`, `extraction_confidence`) |
| **3** | KYC Checklist & Routing | `Code` + `IF/ELSE` | Deterministic check (`has_id_proof && has_income_proof && has_bank_statement && monthly_income > 0`). Incomplete KYC skips Stages 4–6 and dispatches a missing-documents notification |
| **4** | Credit Data Retrieval | `HTTP Request` | Calls `GET /api/credit-bureau?id={id_number}` (also supports `POST`) returning credit score (300–850), utilization %, active loans, and default history |
| **5** | Risk Assessment & Memo | `LLM` (`gemini-3.8-flash`) | Computes Debt-to-Income (DTI) ratio, risk tier (`LOW`/`MEDIUM`/`HIGH`), `recommended_decision`, `max_eligible_amount` (INR), and a 3-bullet `underwriting_memo` |
| **6** | Human Underwriter Approval | `Human Input` | Pauses in `PENDING_HUMAN_APPROVAL` / `HIGH_RISK_FLAGGED`; officer approves or rejects via the Underwriter Workbench (`POST /api/applications/[id]/review`) |
| **7** | Applicant Notification | `LLM` + `Output/End` | Generates formal loan decision email in INR and records it in the Notifications Outbox |

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The local persistent store (`data/applications.json`) ships pre-seeded with 5 applications across every workflow state (`APPROVED`, `PENDING_HUMAN_APPROVAL`, `HIGH_RISK_FLAGGED`, `REJECTED_INCOMPLETE_KYC`, and `NEWLY_SUBMITTED`).

## Environment Configuration

Copy `.env.example` to `.env.local` and configure your preferred inference backend:

1. **Google Gemini API**
   - Set `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/app/apikey)
   - Default models: `gemini-3.8-flash` (primary) and `gemini-3.5-flash-lite` (fallback)
2. **Local Ollama (Self-Hosted)**
   - Pull a model (`ollama pull llama3.2`) and run Ollama at `http://localhost:11434`
3. **Deterministic Fallback Engine**
   - Runs automatically if no external LLM key is configured, ensuring uninterrupted local execution.

## Production Build & Deployment

```bash
npm run lint
npm run build
npm run start
```

Health check endpoint: `GET /api/health`

## Dify Studio Integration

1. Import `dify/loan-processing-dify-workflow.yml` into Dify Studio (or download it from **Tab 4** inside the application).
2. Configure your Gemini provider credentials in Dify Model Providers (`gemini-3.8-flash` / `gemini-3.5-flash-lite`).
3. Set the workflow `CREDIT_BUREAU_BASE_URL` environment variable to your deployed application URL (or `http://host.docker.internal:3000` for local Docker Dify).
