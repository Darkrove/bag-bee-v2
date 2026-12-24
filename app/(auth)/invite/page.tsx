import Link from "next/link"
import { env } from "@/env.mjs"

import { acceptInvite } from "@/actions/invite"
import { verifyInviteToken } from "@/lib/invite-token"
import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { Icons } from "@/components/shared/icons"

export const metadata = {
  title: "Invitation",
  description: "Accept your invitation to Famous Bag.",
}

// The token is validated on the server on every request.
export const dynamic = "force-dynamic"

interface InvitePageProps {
  searchParams?: { token?: string }
}

export default function InvitePage({ searchParams }: InvitePageProps) {
  const token = searchParams?.token
  const invite = verifyInviteToken(token, env.AUTH_SECRET)

  return (
    <div className="container grid h-screen w-screen flex-col items-center justify-center lg:max-w-none lg:grid-cols-2 lg:px-0">
      <Link
        href="/login"
        className={cn(
          buttonVariants({ variant: "ghost" }),
          "absolute right-4 top-4 md:right-8 md:top-8"
        )}
      >
        Login
      </Link>
      <div className="hidden h-full bg-muted lg:block" />
      <div className="lg:p-8">
        <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
          <div className="flex flex-col space-y-2 text-center">
            <Icons.logo className="mx-auto size-6" />
            {invite ? (
              <>
                <h1 className="text-2xl font-semibold tracking-tight">
                  You&apos;ve been invited
                </h1>
                <p className="text-sm text-muted-foreground">
                  The shop admin invited{" "}
                  <span className="font-medium text-foreground">
                    {invite.email}
                  </span>{" "}
                  to join Famous Bag. Accept the invitation, then sign in
                  with that same email address (Google or email link) in
                  this browser to create your account. This invitation
                  expires at{" "}
                  {invite.expiresAt.toLocaleTimeString("en-IN", {
                    hour: "numeric",
                    minute: "2-digit",
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                  .
                </p>
              </>
            ) : (
              <>
                <h1 className="text-2xl font-semibold tracking-tight">
                  Invitation expired or invalid
                </h1>
                <p className="text-sm text-muted-foreground">
                  This invitation link is no longer valid — invitation links
                  expire after 1 hour. Please ask the shop admin to send you
                  a new invitation link.
                </p>
              </>
            )}
          </div>
          {invite && token ? (
            <form action={acceptInvite}>
              <input type="hidden" name="token" value={token} />
              <button type="submit" className={cn(buttonVariants(), "w-full")}>
                Accept invitation &amp; sign in
              </button>
            </form>
          ) : (
            <Link href="/login" className={cn(buttonVariants())}>
              Go to login
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
