import NextAuth, { type DefaultSession, type NextAuthConfig } from "next-auth";
import crypto from "crypto";
import { authConfig } from "./auth.config";
import { sha256 } from "@/lib/crypto";
import { supabaseAdmin } from "@/src/lib/supabase";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      discordId?: string;
    } & DefaultSession["user"];
  }
}

export const authOptions: NextAuthConfig = {
  ...authConfig,
  secret: process.env.NEXTAUTH_SECRET,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, account }) {
      if (account && account.provider === "discord") {
        const discordId = account.providerAccountId;
        const email = user?.email ?? `${discordId}@discord.local`;
        token.discordId = discordId;
        token.email = email;

        try {
          const { data: existing } = await supabaseAdmin
            .from("accounts")
            .select("id, discord_id")
            .or(`discord_id.eq.${discordId},email.eq.${email}`)
            .maybeSingle();

          if (existing) {
            if (!existing.discord_id) {
              await supabaseAdmin
                .from("accounts")
                .update({ discord_id: discordId })
                .eq("id", existing.id);
            }
            token.accountId = existing.id;
          } else {
            const rawApiKey = "vak_" + crypto.randomBytes(24).toString("hex");
            const { data: created } = await supabaseAdmin
              .from("accounts")
              .insert({
                email,
                discord_id: discordId,
                api_key: sha256(rawApiKey),
                plan: "b",
                expires_at: new Date(Date.now() + 30 * 86400_000).toISOString(),
              })
              .select("id")
              .single();

            if (created) {
              token.accountId = created.id;
            }
          }
        } catch {
          // Resolved lazily in dashboard API routes if DB is temporarily unreachable at sign-in
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (typeof token.accountId === "string") {
          session.user.id = token.accountId;
        } else if (typeof token.sub === "string") {
          session.user.id = token.sub;
        }
        if (typeof token.discordId === "string") {
          session.user.discordId = token.discordId;
        }
      }
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authOptions);

export async function getServerSession(_options?: NextAuthConfig) {
  return auth();
}
