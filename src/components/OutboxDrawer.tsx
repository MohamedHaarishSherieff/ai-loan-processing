"use client";

import { NotificationEmail } from "@/types/loan";
import { CheckCircle2, FileWarning, Mail, X, XCircle } from "lucide-react";

interface OutboxDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationEmail[];
}

export function OutboxDrawer({ open, onClose, notifications }: OutboxDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Sent Notifications / Outbox ({notifications.length})
              </h2>
              <p className="text-xs text-slate-500">
                Stage 7 Applicant Decision Emails (Zero-Cost Local Delivery Simulator)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-5">
          {notifications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No notifications sent yet. Approve/Reject a pending loan or submit an incomplete KYC
              application to see Stage 7 emails appear here live.
            </div>
          ) : (
            notifications.map((email) => (
              <div
                key={email.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {email.decision_type === "APPROVED" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" /> Sanction Approved
                        </span>
                      )}
                      {email.decision_type === "REJECTED" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                          <XCircle className="h-3 w-3" /> Application Declined
                        </span>
                      )}
                      {email.decision_type === "INCOMPLETE_KYC" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-700">
                          <FileWarning className="h-3 w-3" /> Incomplete KYC Notice
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-slate-400">
                        {email.application_id}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-slate-900">{email.subject}</h3>
                    <p className="text-xs text-slate-500">
                      To: <span className="font-medium text-slate-700">{email.to_name}</span> &lt;
                      {email.to_email}&gt;
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-slate-400">
                    <div>{new Date(email.sent_at).toLocaleString()}</div>
                    <div className="mt-0.5 uppercase tracking-wide text-slate-500">
                      Mode: {email.mode_used}
                    </div>
                  </div>
                </div>
                <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-700">
                  {email.body}
                </pre>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
