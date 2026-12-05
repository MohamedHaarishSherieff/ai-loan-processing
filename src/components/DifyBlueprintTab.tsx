"use client";

import { useState } from "react";
import {
  DIFY_DOC_EXTRACTION_PROMPT,
  DIFY_KYC_PYTHON_CODE,
  DIFY_RISK_ASSESSMENT_PROMPT,
  DIFY_WORKFLOW_YAML,
} from "@/lib/dify-dsl";
import {
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Play,
  Terminal,
} from "lucide-react";

export function DifyBlueprintTab() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [testPan, setTestPan] = useState("ABCDE1234F");
  const [bureauTestResult, setBureauTestResult] = useState<string | null>(null);
  const [testingBureau, setTestingBureau] = useState(false);

  function handleCopy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  }

  async function testCreditEndpoint() {
    setTestingBureau(true);
    try {
      const res = await fetch(`/api/credit-bureau?id=${encodeURIComponent(testPan)}`);
      const data = await res.json();
      setBureauTestResult(JSON.stringify(data, null, 2));
    } catch (err) {
      setBureauTestResult(
        JSON.stringify({ error: err instanceof Error ? err.message : "Request failed" }, null, 2)
      );
    } finally {
      setTestingBureau(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner + Download DSL */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-white to-emerald-50 p-6 shadow-sm">
        <div className="max-w-2xl space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-0.5 text-xs font-semibold text-blue-800">
            <FileCode2 className="h-3.5 w-3.5" />
            Import-Ready Dify DSL v0.5.0 · 100% Free Stack
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Dify Studio Blueprint & ₹0 Setup Guide
          </h2>
          <p className="text-xs leading-relaxed text-slate-600">
            Download the import-ready <code className="rounded bg-white px-1.5 py-0.5 font-mono">loan-processing-dify-workflow.yml</code>{" "}
            file, inspect the exact system prompts & Python KYC validator script, and test the live{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono">/api/credit-bureau</code>{" "}
            endpoint that Dify&apos;s HTTP Request node calls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCopy("yaml", DIFY_WORKFLOW_YAML)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            {copiedId === "yaml" ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" /> Copied YAML
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" /> Copy DSL YAML
              </>
            )}
          </button>
          <a
            href="/api/dify-workflow"
            download="loan-processing-dify-workflow.yml"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700"
          >
            <Download className="h-4 w-4" />
            Download loan-processing-dify-workflow.yml
          </a>
        </div>
      </div>

      {/* 7-Stage Dify Node Mapping Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-bold text-slate-900">
          Exact 7-Stage Pipeline ↔ Dify Studio Node Mapping
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-3 py-2 font-semibold">Stage</th>
                <th className="px-3 py-2 font-semibold">Dify Node</th>
                <th className="px-3 py-2 font-semibold">Model / Runtime</th>
                <th className="px-3 py-2 font-semibold">Role in Loan Pipeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="px-3 py-2 font-semibold">1. Application Received</td>
                <td className="px-3 py-2 font-mono text-blue-700">Start</td>
                <td className="px-3 py-2">User Input Form</td>
                <td className="px-3 py-2">Captures applicant info, INR ask, tenure, raw docs text</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">2. Document Extraction</td>
                <td className="px-3 py-2 font-mono text-blue-700">LLM</td>
                <td className="px-3 py-2 font-mono">gemini-3.8-flash</td>
                <td className="px-3 py-2">Extracts structured JSON & document presence flags</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">3. KYC Checklist</td>
                <td className="px-3 py-2 font-mono text-blue-700">Code + IF/ELSE</td>
                <td className="px-3 py-2 font-mono">Python 3</td>
                <td className="px-3 py-2">
                  Verifies all 3 docs + income &gt; 0; routes incomplete KYC straight to Stage 7
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">4. Credit Data Retrieval</td>
                <td className="px-3 py-2 font-mono text-blue-700">HTTP Request</td>
                <td className="px-3 py-2 font-mono">GET /api/credit-bureau</td>
                <td className="px-3 py-2">Fetches score (300–850), utilization %, active loans, defaults</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">5. Risk Assessment</td>
                <td className="px-3 py-2 font-mono text-blue-700">LLM</td>
                <td className="px-3 py-2 font-mono">gemini-3.8-flash</td>
                <td className="px-3 py-2">Computes DTI %, max eligible ₹, risk level, 3-bullet memo</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">6. Human Underwriter</td>
                <td className="px-3 py-2 font-mono text-blue-700">Human Input</td>
                <td className="px-3 py-2">Approve / Reject Actions</td>
                <td className="px-3 py-2">Pauses workflow for human loan officer review & notes</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-semibold">7. Applicant Notification</td>
                <td className="px-3 py-2 font-mono text-blue-700">LLM + Output / End</td>
                <td className="px-3 py-2 font-mono">gemini-3.5-flash-lite</td>
                <td className="px-3 py-2">Generates final formal decision email in ₹ INR</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Credit Bureau API Tester */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Terminal className="h-4 w-4 text-emerald-600" />
              Stage 4 Credit Bureau HTTP Request Tester (Free Internal Endpoint)
            </h3>
            <p className="text-xs text-slate-500">
              Test <code className="rounded bg-slate-100 px-1 py-0.5">GET /api/credit-bureau?id=PAN</code>{" "}
              (presets: <code className="font-mono">ABCDE1234F</code> = 792,{" "}
              <code className="font-mono">PQRSX9012Z</code> = 548, or any PAN).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={testPan}
              onChange={(e) => setTestPan(e.target.value.toUpperCase())}
              className="w-36 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-xs uppercase"
            />
            <button
              type="button"
              onClick={testCreditEndpoint}
              disabled={testingBureau}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Play className="h-3.5 w-3.5" />
              {testingBureau ? "Calling..." : "Test HTTP Request"}
            </button>
          </div>
        </div>
        {bureauTestResult && (
          <pre className="mt-3 max-h-52 overflow-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-emerald-300">
            {bureauTestResult}
          </pre>
        )}
      </div>

      {/* Copy-Pasteable Prompts & Python Script */}
      <div className="grid gap-6 lg:grid-cols-2">
        <CopyBlock
          id="prompt-extract"
          title="Stage 2 LLM System Prompt (Document Extraction)"
          badge="gemini-3.8-flash"
          code={DIFY_DOC_EXTRACTION_PROMPT}
          copiedId={copiedId}
          onCopy={handleCopy}
        />
        <CopyBlock
          id="prompt-risk"
          title="Stage 5 LLM System Prompt (Risk Assessment & Memo)"
          badge="gemini-3.8-flash"
          code={DIFY_RISK_ASSESSMENT_PROMPT}
          copiedId={copiedId}
          onCopy={handleCopy}
        />
      </div>

      <CopyBlock
        id="python-kyc"
        title="Stage 3 Dify Code Node Script (Python 3 — KYC Checklist Validation)"
        badge="python3"
        code={DIFY_KYC_PYTHON_CODE}
        copiedId={copiedId}
        onCopy={handleCopy}
      />

      {/* Step-by-Step ₹0 Setup Guide */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
          <BookOpen className="h-5 w-5 text-blue-600" />
          Step-by-Step ₹0 Setup Guide (Zero Credit Card, Zero Cloud DB Cost)
        </h3>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wider text-blue-700">
              Step 1 · Free Gemini API Key (₹0)
            </div>
            <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
              <li>
                Open{" "}
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 font-semibold text-blue-600 underline"
                >
                  Google AI Studio <ExternalLink className="h-3 w-3" />
                </a>{" "}
                with a normal Gmail account (no billing card needed).
              </li>
              <li>Click &quot;Create API Key&quot; and copy it.</li>
              <li>
                Paste into <code className="rounded bg-white px-1">.env.local</code> as{" "}
                <code className="rounded bg-white px-1">GEMINI_API_KEY=...</code> and restart{" "}
                <code className="rounded bg-white px-1">npm run dev</code>.
              </li>
              <li>
                Flip the top navbar toggle from <strong>Offline Demo Mode</strong> to{" "}
                <strong>Live Free API</strong>.
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
              Step 2 · Import DSL into Dify (₹0)
            </div>
            <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
              <li>
                Click <strong>Download loan-processing-dify-workflow.yml</strong> above (also saved
                at <code className="rounded bg-white px-1">dify/loan-processing-dify-workflow.yml</code>).
              </li>
              <li>
                Open Dify Cloud Sandbox (free tier) or local Docker Dify (
                <code className="rounded bg-white px-1">docker compose up -d</code>).
              </li>
              <li>
                In Dify Studio, click <strong>Import DSL file</strong> and upload the YAML.
              </li>
              <li>
                In Dify Model Providers, paste your free Google Gemini key and select{" "}
                <code className="rounded bg-white px-1">gemini-3.8-flash</code>.
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wider text-purple-700">
              Step 3 · Optional Local Ollama (₹0 Offline)
            </div>
            <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-700">
              <li>
                Install Ollama locally and run:{" "}
                <code className="rounded bg-white px-1">ollama pull llama3.2</code>.
              </li>
              <li>
                Ensure Ollama runs at{" "}
                <code className="rounded bg-white px-1">http://localhost:11434</code>.
              </li>
              <li>
                For local Docker Dify calling this Next.js Credit Bureau endpoint, keep{" "}
                <code className="rounded bg-white px-1">http://host.docker.internal:3000/api/credit-bureau</code>{" "}
                in the workflow env variable.
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Preview of YAML DSL */}
      <div className="rounded-2xl border border-slate-200 bg-slate-950 p-5 text-slate-100 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
            <Code2 className="h-4 w-4 text-sky-400" />
            loan-processing-dify-workflow.yml (Preview)
          </div>
          <button
            type="button"
            onClick={() => handleCopy("yaml-preview", DIFY_WORKFLOW_YAML)}
            className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
          >
            {copiedId === "yaml-preview" ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> Copy Full YAML
              </>
            )}
          </button>
        </div>
        <pre className="max-h-96 overflow-auto font-mono text-[11px] leading-relaxed text-sky-200">
          {DIFY_WORKFLOW_YAML}
        </pre>
      </div>
    </div>
  );
}

function CopyBlock({
  id,
  title,
  badge,
  code,
  copiedId,
  onCopy,
}: {
  id: string;
  title: string;
  badge: string;
  code: string;
  copiedId: string | null;
  onCopy: (id: string, text: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-slate-100 shadow-sm">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-white">{title}</span>
          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-sky-300">
            {badge}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onCopy(id, code)}
          className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
        >
          {copiedId === id ? (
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
      <pre className="max-h-72 overflow-auto rounded-xl bg-slate-900/90 p-3 font-mono text-[11px] leading-relaxed text-emerald-200">
        {code}
      </pre>
    </div>
  );
}
