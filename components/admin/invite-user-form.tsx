"use client";

import * as React from "react";
import { toast } from "sonner";

import { createInviteLink } from "@/actions/invite";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function InviteUserForm() {
  const [email, setEmail] = React.useState("");
  const [inviteUrl, setInviteUrl] = React.useState<string | null>(null);
  const [invitedEmail, setInvitedEmail] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const linkInputRef = React.useRef<HTMLInputElement>(null);

  async function onGenerate(event: React.FormEvent) {
    event.preventDefault();
    setIsLoading(true);
    setInviteUrl(null);
    try {
      const result = await createInviteLink(email);
      if (result.status === "success") {
        setInviteUrl(result.inviteUrl);
        setInvitedEmail(result.email);
        toast.success("Invitation link created", {
          description: `Share it with ${result.email} — it expires in 1 hour.`,
        });
      } else if (result.status === "exists") {
        toast.info("Already registered", {
          description: `${result.email} already has an account and can sign in directly.`,
        });
      } else {
        toast.error("Could not create invitation", {
          description: result.message,
        });
      }
    } catch {
      toast.error("Could not create invitation", {
        description: "Something went wrong. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function onCopy() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success("Invitation link copied");
    } catch {
      // Clipboard API unavailable (e.g. non-secure context): select the text
      // so the admin can copy it manually.
      linkInputRef.current?.select();
      toast.info("Copy the selected link");
    }
  }

  return (
    <div className="rounded-lg border p-4">
      <h2 className="text-base font-semibold">Invite user</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter the person&apos;s email to generate an invitation link, then
        share it with them (for example on WhatsApp). The link expires in 1
        hour and only works for that email address.
      </p>
      <form
        onSubmit={onGenerate}
        className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end"
      >
        <div className="grid flex-1 gap-1">
          <Label htmlFor="invite-email">Email address</Label>
          <Input
            id="invite-email"
            type="email"
            placeholder="name@example.com"
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isLoading}
          />
        </div>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? "Generating..." : "Generate invite link"}
        </Button>
      </form>
      {inviteUrl && (
        <div className="mt-4 grid gap-1">
          <Label htmlFor="invite-link">
            Invitation link for {invitedEmail} (expires in 1 hour)
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="invite-link"
              ref={linkInputRef}
              readOnly
              value={inviteUrl}
              onFocus={(event) => event.target.select()}
              className="flex-1"
            />
            <Button type="button" variant="outline" onClick={onCopy}>
              Copy link
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
