import type { NextAuthConfig } from "next-auth";
import Discord from "next-auth/providers/discord";

export const authConfig = {
  trustHost: true,
  providers: [
    Discord({
      clientId: process.env.DISCORD_CLIENT_ID ?? process.env.AUTH_DISCORD_ID ?? "",
      clientSecret:
        process.env.DISCORD_CLIENT_SECRET ?? process.env.AUTH_DISCORD_SECRET ?? "",
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET,
  session: {
    strategy: "jwt",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const protectedPrefixes = ["/dashboard", "/projects", "/users", "/settings"];
      const isProtected = protectedPrefixes.some(
        (prefix) =>
          nextUrl.pathname === prefix || nextUrl.pathname.startsWith(`${prefix}/`)
      );

      if (isProtected && !isLoggedIn) {
        return false;
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
