"use client";

import { useState } from "react";
import { APPLICANT_PRESETS, ApplicantPreset } from "@/lib/presets";
import { AIMode, LoanApplication } from "@/types/loan";
import { ApplicationStatusBadge, formatINRClient } from "./StatusBadge";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Send,
  Sparkles,
  Upload,
  UserCheck,
  Zap,
} from "lucide-react";

interface ApplicantPortalTabProps {
  activeMode: AIMode;
  onApplicationCreated: (app: LoanApplication) => void;
  onInspectTrace: (appId: string) => void;
  onOpenUnderwriter: (appId: string) => void;
}

export function ApplicantPortalTab({
  activeMode,
  onApplicationCreated,
  onInspectTrace,
  onOpenUnderwriter,
}: ApplicantPortalTabProps) {
  const [fullName, setFullName] = useState(APPLICANT_PRESETS[0].full_name);
  const [email, setEmail] = useState(APPLICANT_PRESETS[0].email);
  const [phone, setPhone] = useState(APPLICANT_PRESETS[0].phone);
  const [panId, setPanId] = useState(APPLICANT_PRESETS[0].pan_id_number);
  const [requestedAmount, setRequestedAmount] = useState(
    String(APPLICANT_PRESETS[0].requested_amount)
  );
  const [tenureMonths, setTenureMonths] = useState(
    String(APPLICANT_PRESETS[0].tenure_months)
  );
  const [loanPurpose, setLoanPurpose] = useState(APPLICANT_PRESETS[0].loan_purpose);
  const [rawDocumentsText, setRawDocumentsText] = useState(
    APPLICANT_PRESETS[0].raw_documents_text
  );
  const [activePresetId, setActivePresetId] = useState<string>(APPLICANT_PRESETS[0].id);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<LoanApplication | null>(null);

  function loadPreset(preset: ApplicantPreset) {
    setActivePresetId(preset.id);
    setFullName(preset.full_name);
    setEmail(preset.email);
    setPhone(preset.phone);
    setPanId(preset.pan_id_number);
    setRequestedAmount(String(preset.requested_amount));
    setTenureMonths(String(preset.tenure_months));
    setLoanPurpose(preset.loan_purpose);
    setRawDocumentsText(preset.raw_documents_text);
    setErrorMsg(null);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const uploadedText = reader.result;
      if (typeof uploadedText === "string") {
        setRawDocumentsText((prev) =>
          prev.trim()
            ? `${prev.trim()}\n\n--- UPLOADED FILE: ${file.name} ---\n${uploadedText}`
            : uploadedText
        );
      }
    };
    reader.readAsText(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          pan_id_number: panId,
          requested_amount: Number(requestedAmount),
          tenure_months: Number(tenureMonths),
          loan_purpose: loanPurpose,
          raw_documents_text: rawDocumentsText,
          mode: activeMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit loan application");
      }
      setLastCreated(data.application);
      onApplicationCreated(data.application);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* 1-Click Demo Presets */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Zap className="h-4 w-4 text-amber-500" />
              1-Click Load Sample Applicant (Live Viva Demo Presets)
            </h2>
            <p className="text-xs text-slate-500">
              Populate realistic Indian retail KYC & financial documents instantly to test every
              branch of the 7-stage pipeline.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            Execution Mode:{" "}
            <strong className="text-slate-900">
              {activeMode === "offline"
                ? "₹0 Offline Demo Mode"
                : activeMode === "gemini"
                ? "Live Gemini Free Tier"
                : "Local Ollama"}
            </strong>
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {APPLICANT_PRESETS.map((preset) => {
            const selected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => loadPreset(preset)}
                className={`group rounded-xl border p-3.5 text-left transition-all ${
                  selected
                    ? "border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/20"
                    : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{preset.label}</span>
                  <Sparkles
                    className={`h-4 w-4 shrink-0 ${
                      selected ? "text-blue-600" : "text-slate-400 group-hover:text-blue-500"
                    }`}
                  />
                </div>
                <div className="mt-1 inline-block rounded bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 shadow-sm ring-1 ring-slate-200">
                  {preset.badge}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{preset.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Submission Result Banner */}
      {lastCreated && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span className="text-sm font-bold text-slate-900">
                  Application {lastCreated.id} Processed Through Stages 1–
                  {lastCreated.status === "REJECTED_INCOMPLETE_KYC" ? "3 & 7" : "5 (Paused at Stage 6)"}
                </span>
                <ApplicationStatusBadge status={lastCreated.status} />
              </div>
              <p className="text-xs text-slate-600">
                Applicant: <strong>{lastCreated.full_name}</strong> · Requested:{" "}
                <strong>{formatINRClient(lastCreated.requested_amount)}</strong> ·{" "}
                {lastCreated.kyc_result?.is_kyc_complete
                  ? `Credit Score: ${lastCreated.credit_data?.credit_score}/850 · AI Risk: ${lastCreated.risk_assessment?.risk_level} (${lastCreated.risk_assessment?.dti_ratio_pct}% DTI)`
                  : `Incomplete KYC — Skipped Credit Bureau & routed directly to Stage 7 Notification.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onInspectTrace(lastCreated.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
              >
                Inspect 7-Node Trace <ArrowRight className="h-3.5 w-3.5" />
              </button>
              {(lastCreated.status === "PENDING_HUMAN_APPROVAL" ||
                lastCreated.status === "HIGH_RISK_FLAGGED") && (
                <button
                  type="button"
                  onClick={() => onOpenUnderwriter(lastCreated.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Review in Underwriter Workbench
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Intake Form */}
      <form
        onSubmit={handleSubmit}
        className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Stage 1: Applicant & Loan Details
            </h3>
            <p className="text-xs text-slate-500">
              Submitted to <code className="rounded bg-slate-100 px-1 py-0.5">POST /api/applications</code>{" "}
              (Dify Start Node).
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Full Legal Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Phone *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                PAN / ID Number *
              </label>
              <input
                type="text"
                required
                value={panId}
                onChange={(e) => setPanId(e.target.value.toUpperCase())}
                placeholder="ABCDE1234F"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Requested Amount (₹ INR) *
              </label>
              <input
                type="number"
                required
                min={10000}
                step={5000}
                value={requestedAmount}
                onChange={(e) => setRequestedAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <span className="mt-0.5 block text-[11px] text-slate-500">
                Formatted: {formatINRClient(Number(requestedAmount) || 0)}
              </span>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Loan Tenure (Months) *
              </label>
              <select
                value={tenureMonths}
                onChange={(e) => setTenureMonths(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="12">12 Months (1 Yr)</option>
                <option value="24">24 Months (2 Yrs)</option>
                <option value="36">36 Months (3 Yrs)</option>
                <option value="48">48 Months (4 Yrs)</option>
                <option value="60">60 Months (5 Yrs)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Loan Purpose *</label>
              <input
                type="text"
                required
                value={loanPurpose}
                onChange={(e) => setLoanPurpose(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <FileText className="h-4 w-4 text-blue-600" />
                Raw KYC & Financial Documents Text (ID, Salary Slip, Bank Statement) *
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5" />
                Upload .txt / .md Doc
                <input
                  type="file"
                  accept=".txt,.md,.json,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
            <textarea
              required
              rows={11}
              value={rawDocumentsText}
              onChange={(e) => setRawDocumentsText(e.target.value)}
              placeholder="Paste raw OCR / text from PAN card, salary slips, and bank statement summary..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 p-3.5 font-mono text-xs leading-relaxed text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">
              Triggers Stages 1 → 2 (LLM Extract) → 3 (KYC IF/ELSE) → 4 (Credit API) → 5 (LLM Risk) →
              6 (HITL Pause).
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running AI Pipeline...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit & Run 7-Stage Pipeline
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
