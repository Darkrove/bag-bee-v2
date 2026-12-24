import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"

/**
 * Stateless, signed invitation links (no database table needed).
 *
 * An admin generates a link for one specific email address; the link carries
 * an HMAC-SHA256-signed token (signed with AUTH_SECRET) that expires after
 * 1 hour. The invitee opens the link, accepts it (which stores the token in
 * an httpOnly cookie), and then signs in. The `signIn` callback in `auth.ts`
 * only creates a new account if the cookie holds a valid, unexpired invite
 * whose email matches the email being signed in with — so a forwarded link
 * cannot be used to register a different email address.
 *
 * Limitations of the stateless design: within its 1-hour life the link can
 * be reused by that same email (harmless — after the first sign-in the
 * account exists anyway), and it cannot be revoked early. Rotating
 * AUTH_SECRET invalidates all outstanding invites.
 *
 * This module is pure (the secret is passed in) so it can be unit-tested;
 * only call it from server code.
 */

export const INVITE_TTL_MS = 60 * 60 * 1000 // 1 hour
export const INVITE_COOKIE_NAME = "famous-bag-invite"

type InvitePayload = {
  purpose: "invite"
  email: string
  /** Expiry, epoch milliseconds. */
  exp: number
  nonce: string
}

export type VerifiedInvite = {
  email: string
  expiresAt: Date
}

function sign(payloadB64: string, secret: string) {
  // Domain-separated so an invite signature can never be confused with a
  // signature produced for another purpose using the same secret.
  return createHmac("sha256", secret)
    .update(`invite.${payloadB64}`)
    .digest("base64url")
}

export function createInviteToken(
  email: string,
  secret: string | null | undefined,
  now: number = Date.now(),
): string | null {
  const normalized = email.trim().toLowerCase()
  if (!normalized || !secret) return null // fail closed

  const payload: InvitePayload = {
    purpose: "invite",
    email: normalized,
    exp: now + INVITE_TTL_MS,
    nonce: randomBytes(16).toString("base64url"),
  }
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  )
  return `${payloadB64}.${sign(payloadB64, secret)}`
}

export function verifyInviteToken(
  token: string | null | undefined,
  secret: string | null | undefined,
  now: number = Date.now(),
): VerifiedInvite | null {
  if (!token || !secret) return null // fail closed

  const [payloadB64, signature, ...rest] = token.split(".")
  if (!payloadB64 || !signature || rest.length > 0) return null

  const expected = Buffer.from(sign(payloadB64, secret), "utf8")
  const actual = Buffer.from(signature, "utf8")
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null
  }

  let payload: Partial<InvitePayload>
  try {
    payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as Partial<InvitePayload>
  } catch {
    return null
  }

  if (payload.purpose !== "invite") return null
  if (typeof payload.email !== "string" || !payload.email) return null
  if (typeof payload.exp !== "number" || payload.exp <= now) return null
  if (typeof payload.nonce !== "string" || !payload.nonce) return null

  return {
    email: payload.email.trim().toLowerCase(),
    expiresAt: new Date(payload.exp),
  }
}

/** True only if the token is a valid invite for exactly this email. */
export function isInviteValidForEmail(
  token: string | null | undefined,
  email: string | null | undefined,
  secret: string | null | undefined,
  now: number = Date.now(),
): boolean {
  const normalized = email?.trim().toLowerCase()
  if (!normalized) return false
  const invite = verifyInviteToken(token, secret, now)
  return invite !== null && invite.email === normalized
}
