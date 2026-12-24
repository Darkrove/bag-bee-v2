import Link from "next/link"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"
import { Icons } from "@/components/shared/icons"

export const metadata = {
  title: "Registration is invite-only",
  description: "New accounts are created by invitation only.",
}

export default function RegisterPage() {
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
            <h1 className="text-2xl font-semibold tracking-tight">
              Registration is invite-only
            </h1>
            <p className="text-sm text-muted-foreground">
              New accounts can only be created with an invitation from the
              shop admin. If the admin sent you an invitation link, open it
              and sign in with the invited email address — your account will
              be created automatically. Invitation links expire after 1
              hour, so ask the admin for a new one if yours has expired.
            </p>
          </div>
          <Link href="/login" className={cn(buttonVariants())}>
            Go to login
          </Link>
        </div>
      </div>
    </div>
  )
}
