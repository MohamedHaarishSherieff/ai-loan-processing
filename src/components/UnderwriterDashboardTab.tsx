"use client";

import { useState } from "react";
import { AIMode, LoanApplication } from "@/types/loan";
import { ApplicationStatusBadge, formatINRClient } from "./StatusBadge";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  FileSearch,
  Loader2,
  Mail,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  XCircle,
} from "lucide-react";

interface UnderwriterDashboardTabProps {
  applications: LoanApplication[];
  selectedAppId: string;
  onSelectApp: (id: string) => void;
  activeMode: AIMode;
  onApplicationUpdated: (app: LoanApplication) => void;
  onResetDemoData: () => Promise<void>;
  onInspectTrace: (id: string) => void;
  onOpenOutbox: () => void;
}

type FilterOption = "ALL" | "NEEDS_REVIEW" | "APPROVED" | "REJECTED" | "NEW";

export function UnderwriterDashboardTab({
  applications,
  selectedAppId,
  onSelectApp,
  activeMode,
  onApplicationUpdated,
  onResetDemoData,
  onInspectTrace,
  onOpenOutbox,
}: UnderwriterDashboardTabProps) {
  const [filter, setFilter] = useState<FilterOption>("ALL");
  const [notes, setNotes] = useState("");
  const [reviewerName, setReviewerName] = useState("Priya Nair (Lead Underwriter)");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [processingNewId, setProcessingNewId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const totalProcessed = applications.filter((a) => a.status !== "NEWLY_SUBMITTED").length;
  const autoFlaggedKyc = applications.filter(
    (a) => a.status === "REJECTED_INCOMPLETE_KYC"
  ).length;
  const pendingApproval = applications.filter(
    (a) => a.status === "PENDING_HUMAN_APPROVAL" || a.status === "HIGH_RISK_FLAGGED"
  ).length;
  const decidedCount = applications.filter(
    (a) => a.status === "APPROVED" || a.status === "REJECTED"
  ).length;
  const approvedCount = applications.filter((a) => a.status === "APPROVED").length;
  const approvalRate = decidedCount > 0 ? Math.round((approvedCount / decidedCount) * 100) : 0;

  const filteredApps = applications.filter((app) => {
    if (filter === "ALL") return true;
    if (filter === "NEEDS_REVIEW") {
      return app.status === "PENDING_HUMAN_APPROVAL" || app.status === "HIGH_RISK_FLAGGED";
    }
    if (filter === "APPROVED") return app.status === "APPROVED";
    if (filter === "REJECTED") {
      return app.status === "REJECTED" || app.status === "REJECTED_INCOMPLETE_KYC";
    }
    if (filter === "NEW") return app.status === "NEWLY_SUBMITTED";
    return true;
  });

  const selectedApp =
    applications.find((a) => a.id === selectedAppId) || filteredApps[0] || applications[0];

  async function handleReview(decision: "APPROVE" | "REJECT") {
    if (!selectedApp) return;
    setSubmittingReview(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/applications/${selectedApp.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          underwriter_notes: notes,
          reviewer_name: reviewerName,
          mode: activeMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Review action failed");
      setNotes("");
      onApplicationUpdated(data.application);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleRunPipeline(appId: string) {
    setProcessingNewId(appId);
    setActionError(null);
    try {
      const res = await fetch(`/api/applications/${appId}/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: activeMode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Pipeline execution failed");
      onApplicationUpdated(data.application);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to run pipeline");
    } finally {
      setProcessingNewId(null);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      await onResetDemoData();
    } finally {
      setResetting(false);
    }
  }

  const isAwaitingHuman =
    selectedApp?.status === "PENDING_HUMAN_APPROVAL" ||
    selectedApp?.status === "HIGH_RISK_FLAGGED";

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Processed</span>
            <Activity className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{totalProcessed}</div>
          <div className="mt-1 text-xs text-slate-500">
            of {applications.length} total applications
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Auto-Flagged KYC</span>
            <ShieldAlert className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-orange-600">{autoFlaggedKyc}</div>
          <div className="mt-1 text-xs text-slate-500">
            Skipped bureau call via Stage 3 IF/ELSE
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Human Approval</span>
            <UserCheck className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-600">{pendingApproval}</div>
          <div className="mt-1 text-xs text-slate-500">Paused at Stage 6 Human Input node</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Approval Rate</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600">{approvalRate}%</div>
          <div className="mt-1 text-xs text-slate-500">
            {approvedCount} approved of {decidedCount} finalized
          </div>
        </div>
      </div>

      {/* Queue + Workbench Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Queue */}
        <div className="space-y-3 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">Application Queue</h2>
              <button
                type="button"
                onClick={handleReset}
                disabled={resetting}
                title="Restore data/applications.json to the initial seeded records"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className={`h-3 w-3 ${resetting ? "animate-spin" : ""}`} />
                Reset Seed Data
              </button>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {(
                [
                  ["ALL", "All"],
                  ["NEEDS_REVIEW", "HITL Queue"],
                  ["NEW", "New"],
                  ["APPROVED", "Approved"],
                  ["REJECTED", "Rejected"],
                ] as [FilterOption, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    filter === key
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="max-h-[640px] space-y-2.5 overflow-y-auto pr-1">
              {filteredApps.map((app) => {
                const isSelected = selectedApp?.id === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      onSelectApp(app.id);
                      setActionError(null);
                    }}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-blue-500 bg-blue-50/60 ring-2 ring-blue-500/15"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{app.full_name}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {app.id} · PAN {app.pan_id_number}
                        </div>
                      </div>
                      <span className="text-xs font-bold text-slate-800">
                        {formatINRClient(app.requested_amount)}
                      </span>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <ApplicationStatusBadge status={app.status} />
                      {app.risk_assessment && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            app.risk_assessment.risk_level === "HIGH"
                              ? "bg-rose-100 text-rose-700"
                              : app.risk_assessment.risk_level === "MEDIUM"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {app.risk_assessment.risk_level} RISK · DTI {app.risk_assessment.dti_ratio_pct}%
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side-by-Side Underwriter Workbench */}
        <div className="space-y-4 lg:col-span-8">
          {!selectedApp ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
              Select an application from the queue to open the Underwriter Workbench.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              {/* Workbench Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-slate-900">{selectedApp.full_name}</h2>
                    <ApplicationStatusBadge status={selectedApp.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    <span className="font-mono">{selectedApp.id}</span> ·{" "}
                    {selectedApp.email} · {selectedApp.phone} · Request:{" "}
                    <strong className="text-slate-800">
                      {formatINRClient(selectedApp.requested_amount)}
                    </strong>{" "}
                    for {selectedApp.tenure_months}m ({selectedApp.loan_purpose})
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onInspectTrace(selectedApp.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <FileSearch className="h-3.5 w-3.5 text-blue-600" />
                    Inspect 7-Node Trace
                  </button>
                  {selectedApp.notification && (
                    <button
                      type="button"
                      onClick={onOpenOutbox}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      View Sent Email
                    </button>
                  )}
                </div>
              </div>

              {/* Newly Submitted CTA */}
              {selectedApp.status === "NEWLY_SUBMITTED" && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4">
                  <div>
                    <div className="text-sm font-semibold text-sky-900">
                      Application Queued at Stage 1 (Start Node)
                    </div>
                    <p className="text-xs text-sky-700">
                      Click Run AI Pipeline to execute Stages 2–5 live and pause at Stage 6 for your
                      underwriter decision.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={processingNewId === selectedApp.id}
                    onClick={() => handleRunPipeline(selectedApp.id)}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-60"
                  >
                    {processingNewId === selectedApp.id ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Executing Stages 2–5...
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        Run 7-Stage AI Pipeline
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Side-by-Side 3-Column Comparison */}
              <div className="mt-5 grid gap-4 xl:grid-cols-3">
                {/* Col 1: Raw Docs */}
                <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      1. Raw Submitted Docs
                    </span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 ring-1 ring-slate-200">
                      Stage 1 Input
                    </span>
                  </div>
                  <pre className="max-h-72 flex-1 overflow-y-auto whitespace-pre-wrap rounded-lg bg-white p-2.5 font-mono text-[11px] leading-relaxed text-slate-700 ring-1 ring-slate-200/80">
                    {selectedApp.raw_documents_text}
                  </pre>
                </div>

                {/* Col 2: Extracted JSON & KYC Badge */}
                <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      2. Extracted JSON & KYC
                    </span>
                    {selectedApp.kyc_result ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          selectedApp.kyc_result.is_kyc_complete
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-orange-100 text-orange-800"
                        }`}
                      >
                        {selectedApp.kyc_result.is_kyc_complete ? "KYC PASS" : "KYC INCOMPLETE"}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400">Not extracted yet</span>
                    )}
                  </div>

                  {selectedApp.extracted_data ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <KycCheckPill
                          label="ID Proof"
                          passed={selectedApp.extracted_data.has_id_proof}
                        />
                        <KycCheckPill
                          label="Income Proof"
                          passed={selectedApp.extracted_data.has_income_proof}
                        />
                        <KycCheckPill
                          label="Bank Statement"
                          passed={selectedApp.extracted_data.has_bank_statement}
                        />
                        <KycCheckPill
                          label="Income > ₹0"
                          passed={selectedApp.extracted_data.monthly_income > 0}
                        />
                      </div>

                      <div className="rounded-lg bg-white p-2.5 text-xs ring-1 ring-slate-200/80">
                        <div className="flex justify-between py-0.5">
                          <span className="text-slate-500">Employer:</span>
                          <span className="font-medium text-slate-800 text-right">
                            {selectedApp.extracted_data.employer_name}
                          </span>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span className="text-slate-500">Monthly Income:</span>
                          <span className="font-semibold text-slate-900">
                            {formatINRClient(selectedApp.extracted_data.monthly_income)}
                          </span>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span className="text-slate-500">Existing EMI:</span>
                          <span className="font-semibold text-slate-900">
                            {formatINRClient(selectedApp.extracted_data.existing_monthly_emi)}
                          </span>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span className="text-slate-500">Confidence:</span>
                          <span className="font-mono font-semibold text-blue-700">
                            {Math.round(selectedApp.extracted_data.extraction_confidence * 100)}%
                          </span>
                        </div>
                      </div>

                      <pre className="max-h-32 overflow-y-auto rounded-lg bg-slate-900 p-2 font-mono text-[10px] text-emerald-300">
                        {JSON.stringify(selectedApp.extracted_data, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="flex flex-1 items-center justify-center rounded-lg bg-white p-6 text-center text-xs text-slate-400 ring-1 ring-slate-200/70">
                      Pending Stage 2 LLM Extraction
                    </div>
                  )}
                </div>

                {/* Col 3: Credit Bureau & AI Risk Memo */}
                <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      3. Bureau & AI Risk Memo
                    </span>
                    {selectedApp.risk_assessment && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          selectedApp.risk_assessment.risk_level === "HIGH"
                            ? "bg-rose-100 text-rose-800"
                            : selectedApp.risk_assessment.risk_level === "MEDIUM"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {selectedApp.risk_assessment.risk_level} RISK
                      </span>
                    )}
                  </div>

                  {selectedApp.credit_data && selectedApp.risk_assessment ? (
                    <div className="space-y-2.5">
                      <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-xs font-medium text-slate-600">
                            <CreditCard className="h-3.5 w-3.5 text-blue-600" />
                            Bureau Score
                          </span>
                          <span
                            className={`text-lg font-extrabold ${
                              selectedApp.credit_data.credit_score >= 730
                                ? "text-emerald-600"
                                : selectedApp.credit_data.credit_score >= 650
                                ? "text-amber-600"
                                : "text-rose-600"
                            }`}
                          >
                            {selectedApp.credit_data.credit_score}
                            <span className="text-xs font-normal text-slate-400">/850</span>
                          </span>
                        </div>
                        <div className="mt-1.5 grid grid-cols-3 gap-1 border-t border-slate-100 pt-1.5 text-[10px] text-slate-600">
                          <div>
                            Util: <strong>{selectedApp.credit_data.credit_utilization_pct}%</strong>
                          </div>
                          <div>
                            Loans: <strong>{selectedApp.credit_data.active_loans_count}</strong>
                          </div>
                          <div>
                            Defaults:{" "}
                            <strong
                              className={
                                selectedApp.credit_data.past_defaults
                                  ? "text-rose-600"
                                  : "text-emerald-600"
                              }
                            >
                              {selectedApp.credit_data.past_defaults ? "YES" : "NO"}
                            </strong>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-lg bg-white p-2.5 text-xs ring-1 ring-slate-200/80">
                        <div className="flex justify-between py-0.5">
                          <span className="text-slate-500">DTI Ratio:</span>
                          <strong
                            className={
                              selectedApp.risk_assessment.dti_ratio_pct > 50
                                ? "text-rose-600"
                                : "text-slate-900"
                            }
                          >
                            {selectedApp.risk_assessment.dti_ratio_pct}%
                          </strong>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span className="text-slate-500">Max Eligible:</span>
                          <strong className="text-slate-900">
                            {formatINRClient(selectedApp.risk_assessment.max_eligible_amount)}
                          </strong>
                        </div>
                        <div className="flex justify-between py-0.5">
                          <span className="text-slate-500">AI Suggestion:</span>
                          <strong
                            className={
                              selectedApp.risk_assessment.recommended_decision === "APPROVE"
                                ? "text-emerald-700"
                                : "text-rose-700"
                            }
                          >
                            {selectedApp.risk_assessment.recommended_decision}
                          </strong>
                        </div>
                      </div>

                      <ul className="space-y-1.5 rounded-lg bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 ring-1 ring-slate-200/80">
                        {selectedApp.risk_assessment.underwriting_memo.map((bullet, idx) => (
                          <li key={idx} className="flex gap-1.5">
                            <span className="font-bold text-blue-600">•</span>
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="flex flex-1 items-center justify-center rounded-lg bg-white p-6 text-center text-xs text-slate-400 ring-1 ring-slate-200/70">
                      {selectedApp.status === "REJECTED_INCOMPLETE_KYC"
                        ? "Skipped by Stage 3 IF/ELSE (Incomplete KYC)"
                        : "Pending Stage 4 & Stage 5 execution"}
                    </div>
                  )}
                </div>
              </div>

              {/* Stage 6: Human-in-the-Loop Action Panel */}
              {isAwaitingHuman && (
                <div
                  className={`mt-5 rounded-xl border p-4 ${
                    selectedApp.status === "HIGH_RISK_FLAGGED"
                      ? "border-rose-200 bg-rose-50/60"
                      : "border-amber-200 bg-amber-50/60"
                  }`}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {selectedApp.status === "HIGH_RISK_FLAGGED" ? (
                        <AlertTriangle className="h-5 w-5 text-rose-600" />
                      ) : (
                        <UserCheck className="h-5 w-5 text-amber-600" />
                      )}
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Stage 6: Human Underwriter Decision (HITL Node Paused)
                        </h3>
                        <p className="text-xs text-slate-600">
                          Approving or rejecting immediately resumes Stage 7 and sends a formal
                          decision email to the Outbox.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="md:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Underwriter Notes / Sanction Conditions
                      </label>
                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={
                          selectedApp.risk_assessment?.recommended_decision === "REJECT"
                            ? "e.g., High DTI > policy cap and past bureau default. Suggest reducing ask or adding co-applicant."
                            : "e.g., Verified salary credits and strong credit score. Approved at standard terms."
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Reviewing Officer
                      </label>
                      <input
                        type="text"
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                      />
                    </div>
                  </div>

                  {actionError && (
                    <div className="mt-2 rounded-lg bg-red-100 px-3 py-1.5 text-xs text-red-800">
                      {actionError}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2.5">
                    <button
                      type="button"
                      disabled={submittingReview}
                      onClick={() => handleReview("REJECT")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-700 shadow-sm hover:bg-rose-50 disabled:opacity-60"
                    >
                      {submittingReview ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ThumbsDown className="h-4 w-4" />
                      )}
                      Reject Loan
                    </button>
                    <button
                      type="button"
                      disabled={submittingReview}
                      onClick={() => handleReview("APPROVE")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {submittingReview ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ThumbsUp className="h-4 w-4" />
                      )}
                      Approve Loan
                    </button>
                  </div>
                </div>
              )}

              {/* Recorded Decision Summary */}
              {selectedApp.human_review && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-800">
                      Stage 6 Decision Recorded by {selectedApp.human_review.reviewer_name}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {new Date(selectedApp.human_review.reviewed_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-700">
                    <strong>Notes:</strong> {selectedApp.human_review.underwriter_notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KycCheckPill({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div
      className={`flex items-center gap-1 rounded-md px-2 py-1 font-medium ${
        passed ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
      }`}
    >
      {passed ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : <XCircle className="h-3 w-3 shrink-0" />}
      <span className="truncate">{label}</span>
    </div>
  );
}
