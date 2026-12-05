import { NextResponse } from "next/server";
import { resetStoreToSeed } from "@/lib/store";

export async function POST() {
  const data = await resetStoreToSeed();
  return NextResponse.json(data, { status: 200 });
}
