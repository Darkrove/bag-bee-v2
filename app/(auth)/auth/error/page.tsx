import { Metadata } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Icons } from "@/components/shared/icons";

export const metadata: Metadata = {
  title: "Sign-in problem",
  description: "There was a problem signing you in to Famous Bag.",
};

interface AuthErrorPageProps {
  searchParams?: { error?: string };
}

// Friendly messages for the error codes NextAuth redirects here with
// (pages.error in auth.ts). Raw error codes are never shown to the user,
// and the AccessDenied message does not reveal whether an account exists
// for the email that was used.
const ERROR_MESSAGES: Record<string, { title: string; description: string }> =
  {
    AccessDenied: {
      title: "Registration is invite-only",
      description:
        "This email address doesn't have a valid invitation, so an account can't be created for it. Please ask the shop admin for an invitation link, open it, and then sign in with the invited email address.",
    },
    Verification: {
      title: "That sign-in link has expired",
      description:
        "The link you used is no longer valid — sign-in links expire after a short time and can only be used once. Please go back to the login page and request a new link.",
    },
  };

const DEFAULT_MESSAGE = {
  title: "Something went wrong",
  description:
    "We couldn't sign you in just now. Please go back to the login page and try again. If it keeps happening, please contact the shop admin.",
};

export default function AuthErrorPage({ searchParams }: AuthErrorPageProps) {
  const message =
    (searchParams?.error && ERROR_MESSAGES[searchParams.error]) ||
    DEFAULT_MESSAGE;

  return (
    <div className="container flex h-screen w-screen flex-col items-center justify-center">
      <Link
        href="/"
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "absolute left-4 top-4 md:left-8 md:top-8",
        )}
      >
        <>
          <Icons.chevronLeft className="mr-2 size-4" />
          Back
        </>
      </Link>
      <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
        <div className="flex flex-col space-y-2 text-center">
          <Icons.logo className="mx-auto size-6" />
          <h1 className="text-2xl font-semibold tracking-tight">
            {message.title}
          </h1>
          <p className="text-sm text-muted-foreground">{message.description}</p>
        </div>
        <Link href="/login" className={cn(buttonVariants())}>
          Back to login
        </Link>
      </div>
    </div>
  );
}
