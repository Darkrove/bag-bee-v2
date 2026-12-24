import authConfig from "@/auth.config";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { UserRole } from "@prisma/client";
import NextAuth, { type DefaultSession } from "next-auth";

import { db } from "@/lib/db";
import {
  isEmailAllowlistedForRegistration,
  normalizeEmail,
} from "@/lib/signin-allowlist";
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
    // error: "/auth/error",
  },
  callbacks: {
    // Registration is invite-only: existing users can always sign in, but a
    // new account is only created for emails in ALLOWED_SIGNIN_EMAILS.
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

      // New registration: only for allowlisted emails.
      return isEmailAllowlistedForRegistration(email);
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
  ...authConfig,
  debug: process.env.NODE_ENV !== "production"
});
