import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateKeyString } from "@/lib/crypto";

export async function POST(req: NextRequest, { params }: { params: { scriptId: string } }) {
  const script = await db.script.findUnique({ where: { id: params.scriptId } });
  if (!script) return NextResponse.json({ success: false, message: "Script not found" }, { status: 404 });

  const created = await db.key.create({
    data: {
      projectId: script.projectId,
      scriptId: script.id,
      keyString: generateKeyString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      note: "ad_reward",
    },
  });

  return NextResponse.json({
    success: true,
    data: { key: created.keyString, expires_at: created.expiresAt },
  });
}
