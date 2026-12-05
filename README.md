# FinFlow AI — AI-Powered Loan Application Processing System (₹0 Stack)

An end-to-end Generative AI Capstone project implementing the **7-Stage Loan Application Processing Pipeline** with both a **production-grade Next.js full-stack application** and an **import-ready Dify Studio Workflow DSL (`dify/loan-processing-dify-workflow.yml`)** — running 100% for **₹0** (zero paid APIs, zero cloud database costs, zero credit card dependencies).

## 7-Stage Pipeline & Dify Node Architecture

| Stage | Pipeline Step | Dify Studio Node | Implementation |
| --- | --- | --- | --- |
| **1** | Application Received | `Start` | `POST /api/applications` + Tab 1 Applicant Portal (with 1-click sample presets) |
| **2** | Document Extraction | `LLM` (`gemini-3.8-flash`) | Extracts structured JSON (`applicant_name`, `id_number`, `employer_name`, `monthly_income`, `existing_monthly_emi`, `has_id_proof`, `has_income_proof`, `has_bank_statement`, `extraction_confidence`) |
| **3** | KYC Checklist & Routing | `Code` + `IF/ELSE` | Deterministic check (`has_id_proof && has_income_proof && has_bank_statement && monthly_income > 0`). Incomplete KYC skips Stages 4–6 and sends a missing-docs notification |
| **4** | Credit Data Retrieval | `HTTP Request` | Calls `GET /api/credit-bureau?id={id_number}` (also supports `POST`) returning credit score (300–850), utilization %, active loans, past defaults |
| **5** | Risk Assessment & Memo | `LLM` (`gemini-3.8-flash`) | Computes Debt-to-Income (DTI) ratio, risk level (`LOW`/`MEDIUM`/`HIGH`), `recommended_decision`, `max_eligible_amount` (₹), and 3-bullet `underwriting_memo` |
| **6** | Human Underwriter Approval | `Human Input` | Pauses in `PENDING_HUMAN_APPROVAL` / `HIGH_RISK_FLAGGED`; human officer approves/rejects in Tab 2 Underwriter Workbench (`POST /api/applications/[id]/review`) |
| **7** | Applicant Notification | `LLM` + `Output/End` | Generates formal loan decision email in ₹ INR and stores it in the **Sent Notifications / Outbox** drawer |

## Quick Start (₹0 Immediate Offline Demo)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The local database (`data/applications.json`) is pre-seeded with 5 realistic applications across all states (`Approved`, `Pending Human Review`, `High Risk Flagged`, `Rejected · Incomplete KYC`, and `Newly Submitted`), and works immediately with zero internet and zero API keys in **₹0 Offline Demo Mode**.

## Optional Free Live AI Setup (₹0)

1. **Google AI Studio Free Tier (No Credit Card Required)**
   - Create a free API key at <https://aistudio.google.com/app/apikey>
   - Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY=your_key_here`
   - Restart `npm run dev` and toggle **Live Free API** in the top navbar.
2. **Local Ollama (100% Free & Private)**
   - Install Ollama and run `ollama pull llama3.2`
   - Ensure Ollama is running at `http://localhost:11434`.

## Importing into Dify Studio

1. Download `dify/loan-processing-dify-workflow.yml` (or download from **Tab 4** inside the web app).
2. In Dify Cloud Sandbox or local Docker Dify, click **Import DSL file** and upload `loan-processing-dify-workflow.yml`.
3. Configure Google Gemini (`gemini-3.8-flash` / `gemini-3.5-flash-lite`) in Dify Model Providers using your free Google AI Studio key.
4. Ensure the `CREDIT_BUREAU_BASE_URL` environment variable points to your running Next.js app (`http://host.docker.internal:3000` for Docker Dify).
