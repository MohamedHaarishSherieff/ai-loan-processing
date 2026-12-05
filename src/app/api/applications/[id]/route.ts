import { NextRequest, NextResponse } from "next/server";
import { getApplicationById } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const app = await getApplicationById(id);
  if (!app) {
    return NextResponse.json({ error: `Application ${id} not found` }, { status: 404 });
  }
  return NextResponse.json({ application: app }, { status: 200 });
}
