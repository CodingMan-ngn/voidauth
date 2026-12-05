import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authenticateApiKey } from "@/lib/auth";
import { constantTimeEqual, sha256 } from "@/lib/crypto";

export async function GET(req: NextRequest, { params }: { params: { key: string } }) {
  const auth = await authenticateApiKey(req);
  if (!auth) {
    return NextResponse.json({ success: false, message: "Invalid API key!" }, { status: 401 });
  }
  const hashedParam = sha256(params.key);
  if (
    !constantTimeEqual(auth.apiKey, hashedParam) &&
    !constantTimeEqual(auth.apiKey, params.key)
  ) {
    return NextResponse.json({ success: false, message: "Invalid API key!" }, { status: 401 });
  }

  const projects = await db.project.findMany({
    where: { ownerId: auth.userId },
    select: { id: true },
  });
  const projectIds = projects.map((p) => p.id);

  const [totalKeys, activeKeys, blacklisted] = await Promise.all([
    db.key.count({ where: { projectId: { in: projectIds } } }),
    db.key.count({
      where: {
        projectId: { in: projectIds },
        blacklisted: false,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    }),
    db.key.count({ where: { projectId: { in: projectIds }, blacklisted: true } }),
  ]);

  return NextResponse.json({
    success: true,
    data: { executions_total: totalKeys, unique_users: activeKeys, blacklisted },
  });
}
