"use client";

import { useCallback, useEffect, useState } from "react";
import { ApplicantPortalTab } from "@/components/ApplicantPortalTab";
import { DifyBlueprintTab } from "@/components/DifyBlueprintTab";
import { OutboxDrawer } from "@/components/OutboxDrawer";
import { UnderwriterDashboardTab } from "@/components/UnderwriterDashboardTab";
import { WorkflowInspectorTab } from "@/components/WorkflowInspectorTab";
import {
  AIMode,
  LoanApplication,
  NotificationEmail,
  SystemConfigStatus,
} from "@/types/loan";
import {
  Cpu,
  FileText,
  GitBranch,
  Landmark,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  WifiOff,
  Workflow,
} from "lucide-react";

type TabId = "portal" | "underwriter" | "inspector" | "dify";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>("underwriter");
  const [applications, setApplications] = useState<LoanApplication[]>([]);
  const [notifications, setNotifications] = useState<NotificationEmail[]>([]);
  const [selectedAppId, setSelectedAppId] = useState<string>("");
  const [activeMode, setActiveMode] = useState<AIMode>("offline");
  const [config, setConfig] = useState<SystemConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [outboxOpen, setOutboxOpen] = useState(false);
  const [modeNotice, setModeNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [appsRes, cfgRes] = await Promise.all([
        fetch("/api/applications", { cache: "no-store" }),
        fetch("/api/config", { cache: "no-store" }),
      ]);
      if (appsRes.ok) {
        const data = await appsRes.json();
        setApplications(data.applications || []);
        setNotifications(data.notifications || []);
        setSelectedAppId((prev) =>
          prev && (data.applications || []).some((a: LoanApplication) => a.id === prev)
            ? prev
            : data.applications?.[1]?.id || data.applications?.[0]?.id || ""
        );
      }
      if (cfgRes.ok) {
        const cfg = (await cfgRes.json()) as SystemConfigStatus;
        setConfig(cfg);
        setActiveMode(cfg.active_mode);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleModeToggle(nextTarget: "offline" | "live") {
    setModeNotice(null);
    if (nextTarget === "offline") {
      setActiveMode("offline");
      return;
    }

    if (config?.has_gemini_key) {
      setActiveMode("gemini");
      return;
    }

    if (config?.ollama_reachable) {
      setActiveMode("ollama");
      return;
    }

    setActiveMode("offline");
    setModeNotice(
      "No GEMINI_API_KEY found in .env (and local Ollama not running). Running cleanly in ₹0 Offline Demo Mode — add a free Google AI Studio key in .env.local to enable Live Gemini Free API."
    );
  }

  function handleApplicationCreated(newApp: LoanApplication) {
    setApplications((prev) => [newApp, ...prev.filter((a) => a.id !== newApp.id)]);
    if (newApp.notification) {
      setNotifications((prev) => [
        newApp.notification!,
        ...prev.filter((n) => n.id !== newApp.notification!.id),
      ]);
    }
    setSelectedAppId(newApp.id);
  }

  function handleApplicationUpdated(updated: LoanApplication) {
    setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    if (updated.notification) {
      setNotifications((prev) => [
        updated.notification!,
        ...prev.filter((n) => n.id !== updated.notification!.id),
      ]);
    }
    setSelectedAppId(updated.id);
  }

  async function handleResetDemoData() {
    const res = await fetch("/api/applications/reset", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setApplications(data.applications || []);
      setNotifications(data.notifications || []);
      setSelectedAppId(data.applications?.[0]?.id || "");
    }
  }

  const pendingHitlCount = applications.filter(
    (a) => a.status === "PENDING_HUMAN_APPROVAL" || a.status === "HIGH_RISK_FLAGGED"
  ).length;

  const isLiveMode = activeMode === "gemini" || activeMode === "ollama";

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-sm">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                  FinFlow AI
                </h1>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                  ₹0 FREE STACK
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                7-Stage AI Loan Processing & Dify HITL Blueprint
              </p>
            </div>
          </div>

          {/* Right Controls: Offline/Live Toggle + Outbox */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* ₹0 Offline Demo Mode / Live Free API Toggle */}
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleModeToggle("offline")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  !isLiveMode
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <WifiOff className="h-3.5 w-3.5 text-emerald-600" />
                ₹0 Offline Demo Mode
              </button>
              <button
                type="button"
                onClick={() => handleModeToggle("live")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  isLiveMode
                    ? "bg-blue-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Live Free API
                {config?.has_gemini_key ? " (Gemini)" : config?.ollama_reachable ? " (Ollama)" : ""}
              </button>
            </div>

            {config?.ollama_reachable && (
              <button
                type="button"
                onClick={() => setActiveMode("ollama")}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                  activeMode === "ollama"
                    ? "border-purple-300 bg-purple-50 text-purple-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Cpu className="h-3.5 w-3.5" /> Ollama
              </button>
            )}

            <button
              type="button"
              onClick={() => setOutboxOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Mail className="h-4 w-4 text-blue-600" />
              <span>Outbox</span>
              <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                {notifications.length}
              </span>
            </button>
          </div>
        </div>

        {/* Mode Notice Banner */}
        {modeNotice && (
          <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
            {modeNotice}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <nav className="-mb-px flex gap-2 overflow-x-auto pt-1">
            <TabButton
              active={activeTab === "portal"}
              onClick={() => setActiveTab("portal")}
              icon={FileText}
              label="1. Applicant Portal"
            />
            <TabButton
              active={activeTab === "underwriter"}
              onClick={() => setActiveTab("underwriter")}
              icon={ShieldCheck}
              label="2. Underwriter Dashboard (HITL)"
              badge={pendingHitlCount > 0 ? pendingHitlCount : undefined}
            />
            <TabButton
              active={activeTab === "inspector"}
              onClick={() => setActiveTab("inspector")}
              icon={GitBranch}
              label="3. Workflow Execution Inspector"
            />
            <TabButton
              active={activeTab === "dify"}
              onClick={() => setActiveTab("dify")}
              icon={Workflow}
              label="4. Dify Studio Blueprint & ₹0 Setup"
            />
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-3 text-sm font-medium">Loading local loan database...</p>
          </div>
        ) : (
          <>
            {activeTab === "portal" && (
              <ApplicantPortalTab
                activeMode={activeMode}
                onApplicationCreated={handleApplicationCreated}
                onInspectTrace={(id) => {
                  setSelectedAppId(id);
                  setActiveTab("inspector");
                }}
                onOpenUnderwriter={(id) => {
                  setSelectedAppId(id);
                  setActiveTab("underwriter");
                }}
              />
            )}

            {activeTab === "underwriter" && (
              <UnderwriterDashboardTab
                applications={applications}
                selectedAppId={selectedAppId}
                onSelectApp={setSelectedAppId}
                activeMode={activeMode}
                onApplicationUpdated={handleApplicationUpdated}
                onResetDemoData={handleResetDemoData}
                onInspectTrace={(id) => {
                  setSelectedAppId(id);
                  setActiveTab("inspector");
                }}
                onOpenOutbox={() => setOutboxOpen(true)}
              />
            )}

            {activeTab === "inspector" && (
              <WorkflowInspectorTab
                applications={applications}
                selectedAppId={selectedAppId}
                onSelectApp={setSelectedAppId}
              />
            )}

            {activeTab === "dify" && <DifyBlueprintTab />}
          </>
        )}
      </main>

      <OutboxDrawer
        open={outboxOpen}
        onClose={() => setOutboxOpen(false)}
        notifications={notifications}
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof FileText;
  label: string;
  badge?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
        active
          ? "border-blue-600 text-blue-600"
          : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
      {badge !== undefined && (
        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
          {badge}
        </span>
      )}
    </button>
  );
}
