import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinFlow AI — Loan Application Processing Platform",
  description:
    "Enterprise 7-Stage AI Loan Underwriting Platform & Dify Workflow Orchestration (Next.js, Google Gemini, Ollama, Deterministic Fallback)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
