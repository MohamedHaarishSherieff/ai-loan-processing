import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "finflow-ai-loan-processing",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
