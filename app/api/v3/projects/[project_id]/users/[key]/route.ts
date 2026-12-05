import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authenticateApiKey, requireProjectOwnership } from "@/lib/auth";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { project_id: string; key: string } }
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

  const existing = await db.key.findFirst({
    where: { projectId: params.project_id, keyString: params.key },
  });
  if (!existing) {
    return NextResponse.json(
      { success: false, message: "Key not found" },
      { status: 404 }
    );
  }

  await db.key.delete({ where: { id: existing.id } });
  return NextResponse.json({ success: true, message: "User has been deleted" });
}
