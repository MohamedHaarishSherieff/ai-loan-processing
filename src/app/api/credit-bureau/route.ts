import { NextRequest, NextResponse } from "next/server";
import { lookupCreditBureau } from "@/lib/credit-bureau";

export async function GET(req: NextRequest) {
  const id =
    req.nextUrl.searchParams.get("id") ||
    req.nextUrl.searchParams.get("pan") ||
    req.nextUrl.searchParams.get("id_number");

  if (!id || !id.trim()) {
    return NextResponse.json(
      { error: "Missing required query parameter: id (e.g. /api/credit-bureau?id=ABCDE1234F)" },
      { status: 400 }
    );
  }

  const record = lookupCreditBureau(id);
  return NextResponse.json(record, { status: 200 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const id = String(body?.id || body?.id_number || body?.pan || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "Missing required JSON field: id or id_number" },
        { status: 400 }
      );
    }
    const record = lookupCreditBureau(id);
    return NextResponse.json(record, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
