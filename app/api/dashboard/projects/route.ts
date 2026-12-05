import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authOptions, getServerSession } from "@/auth";
import { resolveAccountFromSession } from "@/lib/dashboard-auth";
import { supabaseAdmin } from "@/src/lib/supabase";

const CreateProjectSchema = z.object({
  name: z.string().min(1).max(80),
  logs_webhook: z.string().url().optional().or(z.literal("")),
  alert_webhook: z.string().url().optional().or(z.literal("")),
  allow_hwid_reset: z.boolean().optional(),
  hwid_cooldown_days: z.number().int().min(0).max(365).optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  const account = await resolveAccountFromSession(session);
  if (!account) {
    return NextResponse.json(
      { success: false, message: "Account lookup failed" },
      { status: 500 }
    );
  }

  const { data: projects, error } = await supabaseAdmin
    .from("projects")
    .select(
      "id, name, logs_webhook, alert_webhook, allow_hwid_reset, hwid_cooldown_days, created_at, scripts(id), keys(id)"
    )
    .eq("owner_id", account.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { success: false, message: "Failed to fetch projects" },
      { status: 500 }
    );
  }

  const formatted = (projects ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    logs_webhook: p.logs_webhook,
    alert_webhook: p.alert_webhook,
    allow_hwid_reset: p.allow_hwid_reset,
    hwid_cooldown_days: p.hwid_cooldown_days,
    created_at: p.created_at,
    script_count: Array.isArray(p.scripts) ? p.scripts.length : 0,
    key_count: Array.isArray(p.keys) ? p.keys.length : 0,
  }));

  return NextResponse.json({ success: true, data: formatted });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 }
    );
  }

  const account = await resolveAccountFromSession(session);
  if (!account) {
    return NextResponse.json(
      { success: false, message: "Account lookup failed" },
      { status: 500 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = CreateProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Invalid project payload" },
      { status: 400 }
    );
  }

  const { data: project, error } = await supabaseAdmin
    .from("projects")
    .insert({
      owner_id: account.id,
      name: parsed.data.name.trim(),
      logs_webhook: parsed.data.logs_webhook || null,
      alert_webhook: parsed.data.alert_webhook || null,
      allow_hwid_reset: parsed.data.allow_hwid_reset ?? true,
      hwid_cooldown_days: parsed.data.hwid_cooldown_days ?? 7,
    })
    .select(
      "id, name, logs_webhook, alert_webhook, allow_hwid_reset, hwid_cooldown_days, created_at"
    )
    .single();

  if (error || !project) {
    return NextResponse.json(
      { success: false, message: "Failed to create project" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      data: {
        ...project,
        script_count: 0,
        key_count: 0,
      },
    },
    { status: 201 }
  );
}
