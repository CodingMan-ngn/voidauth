import crypto from "crypto";
import type { Session } from "next-auth";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { supabaseAdmin } from "@/src/lib/supabase";

export interface ResolvedAccount {
  id: string;
  discord_id: string | null;
  email: string;
}

function extractDiscordId(user: Session["user"]): string | null {
  if (user.discordId) return user.discordId;
  const img = user.image ?? "";
  const match = img.match(/cdn\.discordapp\.com\/avatars\/(\d+)\//);
  return match ? match[1] : null;
}

export async function resolveAccountFromSession(
  session: Session
): Promise<ResolvedAccount | null> {
  const user = session.user;
  if (!user) return null;

  const discordId = extractDiscordId(user);
  const email = user.email ?? (discordId ? `${discordId}@discord.local` : null);

  try {
    if (discordId) {
      const { data: byDiscord } = await supabaseAdmin
        .from("accounts")
        .select("id, discord_id, email")
        .eq("discord_id", discordId)
        .maybeSingle();

      if (byDiscord) return byDiscord;
    }

    if (email) {
      const { data: byEmail } = await supabaseAdmin
        .from("accounts")
        .select("id, discord_id, email")
        .eq("email", email)
        .maybeSingle();

      if (byEmail) {
        if (discordId && !byEmail.discord_id) {
          await supabaseAdmin
            .from("accounts")
            .update({ discord_id: discordId })
            .eq("id", byEmail.id);
        }
        return { ...byEmail, discord_id: discordId ?? byEmail.discord_id };
      }
    }

    if (user.id) {
      const { data: byId } = await supabaseAdmin
        .from("accounts")
        .select("id, discord_id, email")
        .eq("id", user.id)
        .maybeSingle();

      if (byId) return byId;
    }

    if (email || discordId) {
      const rawApiKey = "vak_" + crypto.randomBytes(24).toString("hex");
      const { data: created } = await supabaseAdmin
        .from("accounts")
        .insert({
          email: email ?? `${discordId}@discord.local`,
          discord_id: discordId,
          api_key: sha256(rawApiKey),
          plan: "b",
          expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
        })
        .select("id, discord_id, email")
        .single();

      if (created) return created;
    }
  } catch {
    // Fall back to Prisma if Supabase REST credentials are not configured
  }

  try {
    let prismaAccount = await db.account.findFirst({
      where: {
        OR: [
          ...(discordId ? [{ discordId }] : []),
          ...(email ? [{ email }] : []),
          ...(user.id ? [{ id: user.id }] : []),
        ],
      },
      select: { id: true, discordId: true, email: true },
    });

    if (!prismaAccount && (email || discordId)) {
      const rawApiKey = "vak_" + crypto.randomBytes(24).toString("hex");
      prismaAccount = await db.account.create({
        data: {
          email: email ?? `${discordId}@discord.local`,
          discordId,
          apiKey: sha256(rawApiKey),
          plan: "b",
          expiresAt: new Date(Date.now() + 30 * 86400_000),
        },
        select: { id: true, discordId: true, email: true },
      });
    }

    if (prismaAccount) {
      return {
        id: prismaAccount.id,
        discord_id: prismaAccount.discordId,
        email: prismaAccount.email,
      };
    }
  } catch {
    return null;
  }

  return null;
}
