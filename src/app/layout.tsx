import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinFlow AI — Zero-Cost Loan Application Processing System",
  description:
    "End-to-End 7-Stage AI Loan Underwriting & Dify Workflow Blueprint (₹0 Free Stack: Next.js, Gemini Free Tier / Ollama / Offline Demo Mode)",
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
