import NextAuth from "next-auth";
import crypto from "crypto";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/crypto";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, account }) {
      if (account && account.provider === "discord") {
        const discordId = account.providerAccountId;
        const email = user?.email ?? `${discordId}@discord.local`;

        try {
          let dbAccount = await db.account.findFirst({
            where: {
              OR: [{ discordId }, { email }],
            },
          });

          if (!dbAccount) {
            const rawApiKey = "vak_" + crypto.randomBytes(24).toString("hex");
            dbAccount = await db.account.create({
              data: {
                email,
                discordId,
                apiKey: sha256(rawApiKey),
                plan: "b",
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
              },
            });
          } else if (!dbAccount.discordId) {
            dbAccount = await db.account.update({
              where: { id: dbAccount.id },
              data: { discordId },
            });
          }

          token.accountId = dbAccount.id;
          token.discordId = discordId;
        } catch {
          token.discordId = discordId;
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
      }
      return session;
    },
  },
});
