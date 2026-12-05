"use client";

import { useState } from "react";
import { LoanApplication, StageTraceLog } from "@/types/loan";
import { ApplicationStatusBadge, StageStatusBadge, formatINRClient } from "./StatusBadge";
import { ArrowRight, Check, Copy, Cpu, GitBranch, Timer } from "lucide-react";

interface WorkflowInspectorTabProps {
  applications: LoanApplication[];
  selectedAppId: string;
  onSelectApp: (id: string) => void;
}

export function WorkflowInspectorTab({
  applications,
  selectedAppId,
  onSelectApp,
}: WorkflowInspectorTabProps) {
  const selectedApp =
    applications.find((a) => a.id === selectedAppId) || applications[0];
  const [activeStageNum, setActiveStageNum] = useState<number>(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!selectedApp) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        No applications found.
      </div>
    );
  }

  const trace = selectedApp.pipeline_trace || [];
  const activeStep: StageTraceLog | undefined =
    trace.find((s) => s.stage_number === activeStageNum) || trace[0];

  function copyJson(label: string, payload: unknown) {
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  const totalMs = trace.reduce((sum, s) => sum + (s.execution_ms || 0), 0);

  return (
    <div className="space-y-6">
      {/* Application Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Workflow Execution Inspector (7-Stage Dify-Aligned Trace)
            </h2>
            <p className="text-xs text-slate-500">
              Select any application and click a pipeline node below to inspect exact Input/Output
              JSON payloads, branches, and execution latency.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <Timer className="h-4 w-4 text-blue-600" />
            Total AI/API Latency: <strong>{totalMs} ms</strong>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {applications.map((app) => {
            const active = app.id === selectedApp.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  onSelectApp(app.id);
                  setActiveStageNum(1);
                }}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition ${
                  active
                    ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/20"
                    : "border-slate-200 bg-slate-50 hover:bg-white"
                }`}
              >
                <div>
                  <div className="font-semibold text-slate-900">{app.full_name}</div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {app.id} · {formatINRClient(app.requested_amount)}
                  </div>
                </div>
                <ApplicationStatusBadge status={app.status} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Visual 7-Node Flow */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <GitBranch className="h-4 w-4 text-blue-600" />
            Interactive Pipeline Graph ({selectedApp.id})
          </div>
          <span className="text-xs text-slate-500">
            Mode: <strong className="uppercase">{selectedApp.mode_used}</strong>
          </span>
        </div>

        <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
          {trace.map((step, idx) => {
            const isSelected = activeStep?.stage_number === step.stage_number;
            return (
              <div key={step.stage_number} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveStageNum(step.stage_number)}
                  className={`flex min-w-[175px] flex-col justify-between rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/25"
                      : step.status === "skipped"
                      ? "border-slate-200 bg-slate-100/70 opacity-75 hover:opacity-100"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                        S{step.stage_number} · {step.dify_node_type}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {step.execution_ms}ms
                      </span>
                    </div>
                    <div className="mt-2 text-xs font-bold text-slate-900">{step.stage_name}</div>
                    {step.branch_label && (
                      <div className="mt-1 truncate text-[10px] font-medium text-blue-700">
                        {step.branch_label}
                      </div>
                    )}
                  </div>
                  <div className="mt-3">
                    <StageStatusBadge status={step.status} />
                  </div>
                </button>
                {idx < trace.length - 1 && (
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Expandable Node JSON Inspector */}
      {activeStep && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-blue-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
                  Stage {activeStep.stage_number}
                </span>
                <h3 className="text-base font-bold text-slate-900">{activeStep.stage_name}</h3>
                <StageStatusBadge status={activeStep.status} />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Cpu className="h-3.5 w-3.5" /> Dify Node:{" "}
                  <strong className="text-slate-700">{activeStep.dify_node_type}</strong>
                </span>
                {activeStep.provider_used && (
                  <span>
                    Provider/Endpoint:{" "}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-800">
                      {activeStep.provider_used}
                    </code>
                  </span>
                )}
                <span>Latency: {activeStep.execution_ms} ms</span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Input Payload */}
            <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-slate-100">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  Node Input Payload (JSON)
                </span>
                <button
                  type="button"
                  onClick={() => copyJson("input", activeStep.input_payload)}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                >
                  {copiedKey === "input" ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-80 overflow-auto font-mono text-xs leading-relaxed text-sky-200">
                {JSON.stringify(activeStep.input_payload, null, 2)}
              </pre>
            </div>

            {/* Output Payload */}
            <div className="rounded-xl border border-slate-200 bg-slate-950 p-4 text-slate-100">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Node Output Payload (JSON)
                </span>
                <button
                  type="button"
                  onClick={() => copyJson("output", activeStep.output_payload)}
                  className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                >
                  {copiedKey === "output" ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="max-h-80 overflow-auto font-mono text-xs leading-relaxed text-emerald-200">
                {activeStep.output_payload
                  ? JSON.stringify(activeStep.output_payload, null, 2)
                  : "// Waiting / Skipped — no output produced yet"}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
