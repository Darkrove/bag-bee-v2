/**
 * Registration is invite-only.
 *
 * Existing users (already in the database) can always sign in — that check
 * lives in the `signIn` callback in `auth.ts`. The normal way to add a new
 * user is an invitation link: an admin enters the email on the admin Users
 * page and shares the generated 1-hour link (see `lib/invite-token.ts`).
 *
 * This module is the fallback: a *new* email may also create an account if
 * it is listed in the `ALLOWED_SIGNIN_EMAILS` environment variable
 * (comma-separated, case-insensitive), e.g.
 *
 *   ALLOWED_SIGNIN_EMAILS=staff1@example.com, staff2@example.com
 *
 * To add a staff member: add their email to that variable in Vercel,
 * redeploy, and ask them to sign in once from the login page. After that
 * first sign-in they exist in the database and no longer depend on the
 * allowlist. The variable is optional: unset/empty means no new
 * registrations at all, while existing users are unaffected.
 */
export function normalizeEmail(email: string | null | undefined) {
  return email?.trim().toLowerCase() || null;
}

export function parseAllowedSigninEmails(
  raw: string | null | undefined = process.env.ALLOWED_SIGNIN_EMAILS,
) {
  return new Set(
    (raw ?? "")
      .split(",")
      .map((email) => normalizeEmail(email))
      .filter((email): email is string => email !== null),
  );
}

export function isEmailAllowlistedForRegistration(
  email: string | null | undefined,
  raw?: string | null,
) {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  return parseAllowedSigninEmails(raw).has(normalized);
}
