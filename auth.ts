import { cookies } from "next/headers";
import authConfig from "@/auth.config";
import { env } from "@/env.mjs";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { UserRole } from "@prisma/client";
import NextAuth, { type DefaultSession } from "next-auth";

import { db } from "@/lib/db";
import {
  isEmailAllowlistedForRegistration,
  normalizeEmail,
} from "@/lib/signin-allowlist";
import {
  INVITE_COOKIE_NAME,
  isInviteValidForEmail,
} from "@/lib/invite-token";
import { getUserById } from "@/lib/user";

// More info: https://authjs.dev/getting-started/typescript#module-augmentation
declare module "next-auth" {
  interface Session {
    user: {
      role: UserRole;
    } & DefaultSession["user"];
  }
}

export const {
  handlers: { GET, POST },
  auth,
} = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    // Without this, NextAuth sends denied/failed sign-ins (e.g. the
    // signIn callback returning false for a non-invited email) to its
    // built-in /api/auth/error page showing the raw "AccessDenied" code.
    error: "/auth/error",
  },
  callbacks: {
    // Registration is invite-only: existing users can always sign in, but a
    // new account is only created for an email with a valid invitation
    // (admin-generated 1-hour invite link, accepted in this browser so the
    // invite cookie is present) or listed in ALLOWED_SIGNIN_EMAILS.
    // Returning false here runs before the adapter creates a user, so no
    // partial accounts are left behind. For the email (magic link) provider
    // this also runs before the verification email is sent.
    async signIn({ user, account }) {
      // Already-linked OAuth account (covers providers that may not return
      // an email, e.g. a private GitHub email): always allowed.
      if (account?.provider && account.providerAccountId) {
        const existingAccount = await db.account.findUnique({
          where: {
            provider_providerAccountId: {
              provider: account.provider,
              providerAccountId: account.providerAccountId,
            },
          },
          select: { id: true },
        });
        if (existingAccount) return true;
      }

      const email = normalizeEmail(user?.email);
      if (!email) return false;

      // Existing user signing in (any provider): always allowed, whether or
      // not their email is on the allowlist.
      const existingUser = await db.user.findFirst({
        where: { email: { equals: email, mode: "insensitive" } },
        select: { id: true },
      });
      if (existingUser) return true;

      // New registration: only with a valid invitation for this exact
      // email, or for allowlisted emails. The invite token is re-verified
      // here (signature + expiry + email match), so a forwarded invite link
      // cannot register a different email address.
      if (isEmailAllowlistedForRegistration(email)) return true;

      try {
        const inviteToken = cookies().get(INVITE_COOKIE_NAME)?.value;
        return isInviteValidForEmail(inviteToken, email, env.AUTH_SECRET);
      } catch {
        return false;
      }
    },

    async session({ token, session }) {
      if (session.user) {
        if (token.sub) {
          session.user.id = token.sub;
        }

        if (token.email) {
          session.user.email = token.email;
        }

        if (token.role) {
          session.user.role = token.role;
        }

        session.user.name = token.name;
        session.user.image = token.picture;
      }

      return session;
    },

    async jwt({ token }) {
      if (!token.sub) return token;

      const dbUser = await getUserById(token.sub);

      if (!dbUser) return token;

      token.name = dbUser.name;
      token.email = dbUser.email;
      token.picture = dbUser.image;
      token.role = dbUser.role;

      return token;
    },
  },
  events: {
    // The invite has served its purpose once the account exists; clear the
    // cookie. Best-effort: it also expires on its own within the hour, and
    // it only ever matched the email that just registered.
    async createUser() {
      try {
        cookies().delete(INVITE_COOKIE_NAME);
      } catch {
        // Not in a request context where cookies can be set — ignore.
      }
    },
  },
  ...authConfig,
  debug: process.env.NODE_ENV !== "production"
});
