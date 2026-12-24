"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { env } from "@/env.mjs";
import * as z from "zod";

import { db } from "@/lib/db";
import {
  createInviteToken,
  INVITE_COOKIE_NAME,
  INVITE_TTL_MS,
  verifyInviteToken,
} from "@/lib/invite-token";

const inviteEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export type CreateInviteResult =
  | { status: "success"; inviteUrl: string; email: string; expiresAt: string }
  | { status: "exists"; email: string }
  | { status: "error"; message: string };

/**
 * Admin-only: generate a 1-hour invitation link for one email address.
 * The admin shares the link themselves (e.g. WhatsApp) — no email is sent.
 * The link only works for that exact email address.
 */
export async function createInviteLink(
  rawEmail: string,
): Promise<CreateInviteResult> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return { status: "error", message: "Unauthorized" };
  }

  const parsed = inviteEmailSchema.safeParse({ email: rawEmail });
  if (!parsed.success) {
    return { status: "error", message: "Please enter a valid email address." };
  }
  const email = parsed.data.email;

  const existingUser = await db.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existingUser) {
    return { status: "exists", email };
  }

  const token = createInviteToken(email, env.AUTH_SECRET);
  if (!token) {
    return {
      status: "error",
      message: "Invitations are not configured (missing AUTH_SECRET).",
    };
  }

  const baseUrl = env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  return {
    status: "success",
    inviteUrl: `${baseUrl}/invite?token=${encodeURIComponent(token)}`,
    email,
    expiresAt: new Date(Date.now() + INVITE_TTL_MS).toISOString(),
  };
}

/**
 * Invitee clicked "Accept invitation" on /invite: re-validate the token
 * server-side, store it in an httpOnly cookie, and send them to sign in.
 * The signIn callback checks this cookie when the account is created.
 */
export async function acceptInvite(formData: FormData) {
  const token = formData.get("token");
  const invite =
    typeof token === "string"
      ? verifyInviteToken(token, env.AUTH_SECRET)
      : null;

  if (!invite || typeof token !== "string") {
    // Back to the invite page, which shows the expired/invalid message.
    redirect(
      typeof token === "string" && token
        ? `/invite?token=${encodeURIComponent(token)}`
        : "/invite",
    );
  }

  const maxAgeSeconds = Math.max(
    0,
    Math.floor((invite.expiresAt.getTime() - Date.now()) / 1000),
  );
  cookies().set(INVITE_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });

  redirect("/login");
}
