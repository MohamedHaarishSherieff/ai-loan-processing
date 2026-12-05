import { NextResponse } from "next/server";
import { AIMode, SystemConfigStatus } from "@/types/loan";

export async function GET() {
  const has_gemini_key = Boolean(process.env.GEMINI_API_KEY?.trim());
  const gemini_model = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  const gemini_fallback_model = process.env.GEMINI_FALLBACK_MODEL?.trim() || "gemini-3.5-flash-lite";
  const ollama_base_url = process.env.OLLAMA_BASE_URL?.trim() || "http://localhost:11434";
  const ollama_model = process.env.OLLAMA_MODEL?.trim() || "llama3.2";

  let ollama_reachable = false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 600);
    const res = await fetch(`${ollama_base_url.replace(/\/$/, "")}/api/tags`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    ollama_reachable = res.ok;
  } catch {
    ollama_reachable = false;
  }

  const envMode = process.env.AI_PROVIDER_MODE?.trim();
  let active_mode: AIMode = "offline";
  if (envMode === "gemini" && has_gemini_key) active_mode = "gemini";
  else if (envMode === "ollama" && ollama_reachable) active_mode = "ollama";
  else if (!envMode && has_gemini_key) active_mode = "gemini";

  const payload: SystemConfigStatus = {
    active_mode,
    has_gemini_key,
    gemini_model,
    gemini_fallback_model,
    ollama_base_url,
    ollama_model,
    ollama_reachable,
  };

  return NextResponse.json(payload, { status: 200 });
}
