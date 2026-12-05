import { NextRequest } from "next/server";
import { Redis } from "@upstash/redis";
import { db } from "./db";
import { constantTimeEqual, sha256 } from "./crypto";

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

export async function checkWriteRateLimit(identifier: string): Promise<boolean> {
  if (!redis) return true;
  try {
    const key = `rl:write:${identifier}`;
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, 60);
    }
    return count <= 10;
  } catch {
    return true;
  }
}

export async function authenticateApiKey(
  req: NextRequest
): Promise<{ userId: string; apiKey: string } | null> {
  const header = req.headers.get("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;

  const presented = match[1].trim();
  if (!presented) return null;

  const hashed = sha256(presented);
  const account = await db.account.findFirst({
    where: {
      OR: [{ apiKey: hashed }, { apiKey: presented }],
    },
  });

  if (!account) return null;
  if (
    !constantTimeEqual(account.apiKey, hashed) &&
    !constantTimeEqual(account.apiKey, presented)
  ) {
    return null;
  }

  if (account.expiresAt && account.expiresAt.getTime() <= Date.now()) {
    return null;
  }

  return { userId: account.id, apiKey: account.apiKey };
}

export async function requireProjectOwnership(
  userId: string,
  projectId: string
): Promise<boolean> {
  const project = await db.project.findFirst({
    where: { id: projectId, ownerId: userId },
    select: { id: true },
  });
  return !!project;
}
