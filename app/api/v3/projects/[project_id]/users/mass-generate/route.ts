import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/src/lib/supabase";
import {
  authenticateApiKey,
  checkWriteRateLimit,
  requireProjectOwnership,
} from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: { project_id: string } }
) {
  const auth = await authenticateApiKey(req);
  if (!auth) {
    return NextResponse.json(
      { success: false, message: "Invalid API key!" },
      { status: 401 }
    );
  }

  if (!(await checkWriteRateLimit(auth.apiKey))) {
    return NextResponse.json(
      { success: false, message: "Rate limit exceeded" },
      { status: 429 }
    );
  }

  if (!(await requireProjectOwnership(auth.userId, params.project_id))) {
    return NextResponse.json(
      { success: false, message: "Project not found" },
      { status: 404 }
    );
  }

  const body = await req.json().catch(() => null);
  const count = Number(body?.count ?? 0);
  if (!Number.isInteger(count) || count < 1 || count > 300) {
    return NextResponse.json(
      { success: false, message: "count must be an integer between 1 and 300" },
      { status: 400 }
    );
  }

  const expiresInDays =
    typeof body?.expires_in_days === "number" && body.expires_in_days > 0
      ? body.expires_in_days
      : null;

  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 86400_000).toISOString()
    : null;

  const keys = Array.from({ length: count }, () => crypto.randomUUID());
  const rows = keys.map((keyString) => ({
    project_id: params.project_id,
    key_string: keyString,
    expires_at: expiresAt,
  }));

  const { error } = await supabaseAdmin.from("keys").insert(rows);
  if (error) {
    return NextResponse.json(
      { success: false, message: "Failed to generate keys" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { success: true, data: { keys } },
    { status: 201 }
  );
}
