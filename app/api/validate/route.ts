import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/src/lib/supabase";
import { fireWebhook } from "@/lib/discord";

function hashHwid(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.script_id !== "string" || !body.script_id.trim()) {
    return NextResponse.json(
      { success: false, message: "Bad request" },
      { status: 400 }
    );
  }

  const scriptId = body.script_id.trim();
  const userKey = typeof body.user_key === "string" ? body.user_key.trim() : "";
  const rawHwid = typeof body.hwid === "string" ? body.hwid.trim() : "";
  const ip = getClientIp(req);
  const userAgent = req.headers.get("user-agent") ?? "";
  const hwidHash = rawHwid ? hashHwid(rawHwid) : null;

  const { data: script, error: scriptError } = await supabaseAdmin
    .from("scripts")
    .select("id, name, project_id, mode_ffa, projects(logs_webhook, alert_webhook)")
    .eq("id", scriptId)
    .maybeSingle();

  if (scriptError || !script) {
    return NextResponse.json(
      { success: false, message: "Script not found" },
      { status: 404 }
    );
  }

  const project = Array.isArray(script.projects)
    ? script.projects[0]
    : script.projects;

  if (script.mode_ffa) {
    void supabaseAdmin.from("executions").insert({
      key_id: null,
      script_id: script.id,
      hwid: hwidHash,
      ip,
      user_agent: userAgent,
    });

    void fireWebhook(project?.logs_webhook, {
      embeds: [
        {
          title: "✅ Script Executed",
          color: 3066993,
          fields: [
            { name: "Script", value: script.name, inline: true },
            { name: "Discord", value: "FFA", inline: true },
            { name: "Key", value: "FFA", inline: true },
            { name: "HWID", value: hwidHash ?? "N/A", inline: true },
            { name: "Time", value: new Date().toISOString(), inline: true },
          ],
        },
      ],
    });

    return NextResponse.json({
      success: true,
      data: {
        user_key: null,
        discord_id: null,
        discord_username: null,
        is_premium: false,
        expires_at: null,
        hwid: hwidHash,
      },
    });
  }

  if (!userKey) {
    return NextResponse.json(
      { success: false, message: "Invalid key" },
      { status: 401 }
    );
  }

  const { data: key, error: keyError } = await supabaseAdmin
    .from("keys")
    .select(
      "id, script_id, key_string, discord_id, discord_username, hwid, expires_at, blacklisted, blacklist_reason, blacklist_expires, is_premium"
    )
    .eq("project_id", script.project_id)
    .eq("key_string", userKey)
    .maybeSingle();

  if (keyError || !key) {
    void fireWebhook(project?.alert_webhook, {
      embeds: [
        {
          title: "🚨 Crack Attempt Detected",
          color: 15158332,
          fields: [
            { name: "Type", value: "INVALID_KEY", inline: true },
            { name: "IP", value: ip, inline: true },
            { name: "Key", value: userKey, inline: true },
          ],
        },
      ],
    });
    return NextResponse.json(
      { success: false, message: "Key not found" },
      { status: 404 }
    );
  }

  if (key.script_id && key.script_id !== script.id) {
    return NextResponse.json(
      { success: false, message: "Invalid key" },
      { status: 403 }
    );
  }

  if (key.blacklisted) {
    const banExpired =
      key.blacklist_expires &&
      new Date(key.blacklist_expires).getTime() <= Date.now();
    if (!banExpired) {
      return NextResponse.json(
        {
          success: false,
          message: `Blacklisted: ${key.blacklist_reason ?? "No reason provided"}`,
        },
        { status: 403 }
      );
    }
  }

  if (key.expires_at && new Date(key.expires_at).getTime() <= Date.now()) {
    return NextResponse.json(
      { success: false, message: "Key expired" },
      { status: 403 }
    );
  }

  if (!hwidHash) {
    return NextResponse.json(
      { success: false, message: "Missing HWID" },
      { status: 400 }
    );
  }

  if (!key.hwid) {
    const { error: bindError } = await supabaseAdmin
      .from("keys")
      .update({ hwid: hwidHash })
      .eq("id", key.id);

    if (bindError) {
      return NextResponse.json(
        { success: false, message: "Failed to bind HWID" },
        { status: 500 }
      );
    }
  } else if (key.hwid !== hwidHash) {
    void fireWebhook(project?.alert_webhook, {
      embeds: [
        {
          title: "🚨 Crack Attempt Detected",
          color: 15158332,
          fields: [
            { name: "Type", value: "HWID_MISMATCH", inline: true },
            { name: "IP", value: ip, inline: true },
            { name: "Key", value: key.key_string, inline: true },
          ],
        },
      ],
    });

    return NextResponse.json(
      { success: false, message: "HWID mismatch. Reset your HWID." },
      { status: 403 }
    );
  }

  await supabaseAdmin.from("executions").insert({
    key_id: key.id,
    script_id: script.id,
    hwid: hwidHash,
    ip,
    user_agent: userAgent,
  });

  void fireWebhook(project?.logs_webhook, {
    embeds: [
      {
        title: "✅ Script Executed",
        color: 3066993,
        fields: [
          { name: "Script", value: script.name, inline: true },
          {
            name: "Discord",
            value: key.discord_id ? `<@${key.discord_id}>` : "Unlinked",
            inline: true,
          },
          { name: "Key", value: key.key_string, inline: true },
          { name: "HWID", value: hwidHash, inline: true },
          { name: "Time", value: new Date().toISOString(), inline: true },
        ],
      },
    ],
  });

  return NextResponse.json({
    success: true,
    data: {
      user_key: key.key_string,
      discord_id: key.discord_id,
      discord_username: key.discord_username,
      is_premium: key.is_premium,
      expires_at: key.expires_at,
      hwid: hwidHash,
    },
  });
}
