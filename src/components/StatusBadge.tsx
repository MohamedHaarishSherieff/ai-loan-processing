"use client";

import { ApplicationStatus, StageStatus } from "@/types/loan";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileWarning,
  PauseCircle,
  SkipForward,
  Sparkles,
  XCircle,
} from "lucide-react";

const STATUS_STYLES: Record<
  ApplicationStatus,
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  APPROVED: {
    label: "Approved",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  PENDING_HUMAN_APPROVAL: {
    label: "Pending Human Review",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: PauseCircle,
  },
  HIGH_RISK_FLAGGED: {
    label: "High Risk Flagged",
    className: "bg-rose-50 text-rose-700 border-rose-200",
    icon: AlertTriangle,
  },
  REJECTED_INCOMPLETE_KYC: {
    label: "Rejected · Incomplete KYC",
    className: "bg-orange-50 text-orange-700 border-orange-200",
    icon: FileWarning,
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-red-50 text-red-700 border-red-200",
    icon: XCircle,
  },
  NEWLY_SUBMITTED: {
    label: "Newly Submitted",
    className: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Sparkles,
  },
};

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  const cfg = STATUS_STYLES[status];
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      {cfg.label}
    </span>
  );
}

export function StageStatusBadge({ status }: { status: StageStatus }) {
  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
        <CheckCircle2 className="h-3 w-3" /> Completed
      </span>
    );
  }
  if (status === "waiting_human") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
        <PauseCircle className="h-3 w-3" /> Paused (HITL)
      </span>
    );
  }
  if (status === "skipped") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
        <SkipForward className="h-3 w-3" /> Skipped
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-red-800">
        <XCircle className="h-3 w-3" /> Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">
      <Clock className="h-3 w-3" /> Pending
    </span>
  );
}

export function formatINRClient(amount: number): string {
  if (!Number.isFinite(amount)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}
