import { NextResponse } from "next/server";
import { DIFY_WORKFLOW_YAML } from "@/lib/dify-dsl";

export async function GET() {
  return new NextResponse(DIFY_WORKFLOW_YAML, {
    status: 200,
    headers: {
      "Content-Type": "application/x-yaml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="loan-processing-dify-workflow.yml"',
    },
  });
}
