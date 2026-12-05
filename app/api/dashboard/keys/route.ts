import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { authOptions, getServerSession } from "@/auth";
import { resolveAccountFromSession } from "@/lib/dashboard-auth";
import { supabaseAdmin } from "@/src/lib/supabase";

async function verifyOwner(accountId: string, projectId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("owner_id", accountId)
    .maybeSingle();
  return !!data;
}

export async function GET(req: NextRequest) {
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

  const projectId = req.nextUrl.searchParams.get("project_id");
  if (!projectId) {
    return NextResponse.json(
      { success: false, message: "project_id is required" },
      { status: 400 }
    );
  }

  if (!(await verifyOwner(account.id, projectId))) {
    return NextResponse.json(
      { success: false, message: "Project not found" },
      { status: 404 }
    );
  }

  const { data: keys, error } = await supabaseAdmin
    .from("keys")
    .select(
      "id, key_string, discord_id, discord_username, hwid, expires_at, blacklisted, blacklist_reason, is_premium, created_at"
    )
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { success: false, message: "Failed to load keys" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true, data: keys ?? [] });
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
  const projectId = body?.project_id;
  const count = Number(body?.count ?? 1);
  const expiresInDays =
    typeof body?.expires_in_days === "number" && body.expires_in_days > 0
      ? body.expires_in_days
      : null;

  if (!projectId || !Number.isInteger(count) || count < 1 || count > 300) {
    return NextResponse.json(
      { success: false, message: "Invalid project_id or count (1-300)" },
      { status: 400 }
    );
  }

  if (!(await verifyOwner(account.id, projectId))) {
    return NextResponse.json(
      { success: false, message: "Project not found" },
      { status: 404 }
    );
  }

  const expiresAt = expiresInDays
    ? new Date(Date.now() + expiresInDays * 86400_000).toISOString()
    : null;

  const rows = Array.from({ length: count }, () => ({
    project_id: projectId,
    key_string: crypto.randomUUID(),
    discord_id: typeof body?.discord_id === "string" ? body.discord_id : null,
    note: typeof body?.note === "string" ? body.note : null,
    is_premium: Boolean(body?.is_premium),
    expires_at: expiresAt,
  }));

  const { data: inserted, error } = await supabaseAdmin
    .from("keys")
    .insert(rows)
    .select(
      "id, key_string, discord_id, discord_username, hwid, expires_at, blacklisted, blacklist_reason, is_premium, created_at"
    );

  if (error) {
    return NextResponse.json(
      { success: false, message: "Failed to generate keys" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { success: true, data: inserted ?? [] },
    { status: 201 }
  );
}

export async function PATCH(req: NextRequest) {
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
  const projectId = body?.project_id;
  const keyString = body?.key_string;
  const action = body?.action as
    | "reset-hwid"
    | "blacklist"
    | "unblacklist"
    | undefined;

  if (!projectId || !keyString || !action) {
    return NextResponse.json(
      { success: false, message: "Invalid request" },
      { status: 400 }
    );
  }

  if (!(await verifyOwner(account.id, projectId))) {
    return NextResponse.json(
      { success: false, message: "Project not found" },
      { status: 404 }
    );
  }

  let updatePayload: Record<string, unknown> = {};
  if (action === "reset-hwid") {
    updatePayload = { hwid: null, hwid_last_reset: new Date().toISOString() };
  } else if (action === "blacklist") {
    updatePayload = {
      blacklisted: true,
      blacklist_reason:
        typeof body?.reason === "string" && body.reason.trim()
          ? body.reason.trim()
          : "Blacklisted via dashboard",
    };
  } else if (action === "unblacklist") {
    updatePayload = {
      blacklisted: false,
      blacklist_reason: null,
      blacklist_expires: null,
    };
  }

  const { error } = await supabaseAdmin
    .from("keys")
    .update(updatePayload)
    .eq("project_id", projectId)
    .eq("key_string", keyString);

  if (error) {
    return NextResponse.json(
      { success: false, message: "Failed to update key" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest) {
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
  const projectId =
    body?.project_id ?? req.nextUrl.searchParams.get("project_id");
  const keyString =
    body?.key_string ?? req.nextUrl.searchParams.get("key_string");

  if (!projectId || !keyString) {
    return NextResponse.json(
      { success: false, message: "project_id and key_string are required" },
      { status: 400 }
    );
  }

  if (!(await verifyOwner(account.id, projectId))) {
    return NextResponse.json(
      { success: false, message: "Project not found" },
      { status: 404 }
    );
  }

  const { error } = await supabaseAdmin
    .from("keys")
    .delete()
    .eq("project_id", projectId)
    .eq("key_string", keyString);

  if (error) {
    return NextResponse.json(
      { success: false, message: "Failed to delete key" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
