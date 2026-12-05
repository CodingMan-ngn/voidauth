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
  if (!body || typeof body.user_key !== "string" || !body.user_key.trim()) {
    return NextResponse.json(
      { success: false, message: "400 Bad Request" },
      { status: 400 }
    );
  }

  const { data: project, error: projectError } = await supabaseAdmin
    .from("projects")
    .select("id, allow_hwid_reset, hwid_cooldown_days")
    .eq("id", params.project_id)
    .maybeSingle();

  if (projectError || !project) {
    return NextResponse.json(
      { success: false, message: "Project not found" },
      { status: 404 }
    );
  }

  const force = body.force === true;
  if (!force && !project.allow_hwid_reset) {
    return NextResponse.json(
      { success: false, message: "HWID reset is disabled for this project." },
      { status: 400 }
    );
  }

  const { data: key, error: keyError } = await supabaseAdmin
    .from("keys")
    .select("id, hwid_last_reset")
    .eq("project_id", params.project_id)
    .eq("key_string", body.user_key.trim())
    .maybeSingle();

  if (keyError || !key) {
    return NextResponse.json(
      { success: false, message: "Key not found" },
      { status: 404 }
    );
  }

  if (!force && key.hwid_last_reset) {
    const cooldownDays = project.hwid_cooldown_days ?? 7;
    const cooldownMs = cooldownDays * 86400_000;
    if (Date.now() - new Date(key.hwid_last_reset).getTime() < cooldownMs) {
      return NextResponse.json(
        { success: false, message: "Reset too frequent. Use force: true to bypass." },
        { status: 400 }
      );
    }
  }

  const { error: updateError } = await supabaseAdmin
    .from("keys")
    .update({
      hwid: null,
      hwid_last_reset: new Date().toISOString(),
    })
    .eq("id", key.id);

  if (updateError) {
    return NextResponse.json(
      { success: false, message: "Failed to reset HWID" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "Successfully reset",
  });
}
