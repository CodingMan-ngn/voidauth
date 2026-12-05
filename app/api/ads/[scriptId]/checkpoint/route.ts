import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const PROVIDERS = ["lootlabs", "linkvertise", "workink"] as const;

export async function POST(req: NextRequest, { params }: { params: { scriptId: string } }) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const body = await req.json().catch(() => null);
  if (!body || typeof body.step !== "number") {
    return NextResponse.json({ success: false, message: "Bad request" }, { status: 400 });
  }

  const script = await db.script.findUnique({ where: { id: params.scriptId } });
  if (!script) return NextResponse.json({ success: false, message: "Script not found" }, { status: 404 });

  const total = PROVIDERS.length;
  const step = Math.max(0, Math.min(total, body.step));
  const nextUrl = step < total ? `/ads/${params.scriptId}?step=${step + 1}` : null;

  return NextResponse.json({ success: true, next: nextUrl });
}
