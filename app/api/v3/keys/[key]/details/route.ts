import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authenticateApiKey } from "@/lib/auth";
import { constantTimeEqual, sha256 } from "@/lib/crypto";

export async function GET(req: NextRequest, { params }: { params: { key: string } }) {
  const auth = await authenticateApiKey(req);
  if (!auth) {
    return NextResponse.json(
      { success: false, message: "Invalid API key!" },
      { status: 401 }
    );
  }
  const hashedParam = sha256(params.key);
  if (
    !constantTimeEqual(auth.apiKey, hashedParam) &&
    !constantTimeEqual(auth.apiKey, params.key)
  ) {
    return NextResponse.json({ success: false, message: "Wrong API key" }, { status: 401 });
  }

  const account = await db.account.findUnique({
    where: { id: auth.userId },
    include: {
      projects: {
        include: { scripts: { select: { id: true, name: true, createdAt: true } } },
      },
    },
  });
  if (!account) {
    return NextResponse.json({ success: false, message: "Invalid API key!" }, { status: 401 });
  }

  const projectIds = account.projects.map((p) => p.id);
  const execCount = await db.key.count({ where: { projectId: { in: projectIds } } });

  return NextResponse.json({
    success: true,
    data: {
      plan: account.plan,
      expires_at: account.expiresAt,
      projects: account.projects,
      total_executions: execCount,
    },
  });
}
