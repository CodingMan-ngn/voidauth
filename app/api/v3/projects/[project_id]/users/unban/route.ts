import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { authenticateApiKey, requireProjectOwnership } from "@/lib/auth";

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

  const userKey = req.nextUrl.searchParams.get("user_key");
  if (!userKey) {
    return NextResponse.json(
      { success: false, message: "400 Bad Request" },
      { status: 400 }
    );
  }

  const key = await db.key.findFirst({
    where: { projectId: params.project_id, keyString: userKey },
  });
  if (!key) {
    return NextResponse.json(
      { success: false, message: "Key not found" },
      { status: 404 }
    );
  }

  await db.key.update({
    where: { id: key.id },
    data: { blacklisted: false, blacklistReason: null, blacklistExpires: null },
  });

  return NextResponse.json({ success: true, message: "Successfully unbanned" });
}
