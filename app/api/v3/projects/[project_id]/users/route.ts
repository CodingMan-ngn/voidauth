import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/src/lib/supabase";
import {
  authenticateApiKey,
  checkWriteRateLimit,
  requireProjectOwnership,
} from "@/lib/auth";

const CreateSchema = z.object({
  discord_id: z.string().optional(),
  discord_username: z.string().optional(),
  script_id: z.string().uuid().optional(),
  expires_at: z.number().int().nullable().optional(),
  note: z.string().optional(),
  is_premium: z.boolean().optional(),
});

async function generateUniqueKey(): Promise<string> {
  for (let i = 0; i < 5; i++) {
    const candidate = crypto.randomUUID();
    const { data: existing } = await supabaseAdmin
      .from("keys")
      .select("id")
      .eq("key_string", candidate)
      .maybeSingle();

    if (!existing) {
      return candidate;
    }
  }
  throw new Error("Unable to generate unique key");
}

export async function GET(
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

  if (!(await requireProjectOwnership(auth.userId, params.project_id))) {
    return NextResponse.json(
      { success: false, message: "Project not found" },
      { status: 404 }
    );
  }

  const { data: keys, error } = await supabaseAdmin
    .from("keys")
    .select(
      "key_string, discord_id, discord_username, hwid, expires_at, blacklisted, is_premium, created_at"
    )
    .eq("project_id", params.project_id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { success: false, message: "Failed to load keys" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    data: keys ?? [],
  });
}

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
  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "400 Bad Request" },
      { status: 400 }
    );
  }

  let resolvedExpiresAt: string | null = null;
  if (typeof parsed.data.expires_at === "number") {
    resolvedExpiresAt = new Date(parsed.data.expires_at * 1000).toISOString();
  } else if (parsed.data.script_id) {
    const { data: adConfig } = await supabaseAdmin
      .from("ad_configs")
      .select("key_duration_days")
      .eq("script_id", parsed.data.script_id)
      .maybeSingle();

    if (adConfig?.key_duration_days) {
      resolvedExpiresAt = new Date(
        Date.now() + adConfig.key_duration_days * 86400_000
      ).toISOString();
    }
  }

  let keyString: string;
  try {
    keyString = await generateUniqueKey();
  } catch {
    return NextResponse.json(
      { success: false, message: "Key generation failed" },
      { status: 500 }
    );
  }

  const { error: insertError } = await supabaseAdmin.from("keys").insert({
    project_id: params.project_id,
    script_id: parsed.data.script_id ?? null,
    key_string: keyString,
    discord_id: parsed.data.discord_id ?? null,
    discord_username: parsed.data.discord_username ?? null,
    expires_at: resolvedExpiresAt,
    note: parsed.data.note ?? null,
    is_premium: parsed.data.is_premium ?? false,
  });

  if (insertError) {
    return NextResponse.json(
      { success: false, message: "Failed to create key" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      message: "Success",
      data: { key_string: keyString },
    },
    { status: 201 }
  );
}
