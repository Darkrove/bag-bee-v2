"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  RefreshCw,
  Truck,
} from "lucide-react";
import { format } from "date-fns";

import { reissueDeliveryOtp, verifyDeliveryOtp } from "@/actions/delivery";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { createWhatsAppDraftUrl } from "@/lib/whatsapp";
import { Icons } from "@/components/shared/icons";

interface DeliveryStatusProps {
  invoiceId: number;
  customerName: string;
  customerPhone: string;
  deliveredAt: Date | null;
  deliveryOtpExpiresAt: Date | null;
}

export function DeliveryStatus({
  invoiceId,
  customerName,
  customerPhone,
  deliveredAt: initialDeliveredAt,
  deliveryOtpExpiresAt,
}: DeliveryStatusProps) {
  const [otp, setOtp] = useState("");
  const [deliveredAt, setDeliveredAt] = useState(
    initialDeliveredAt?.toISOString() ?? null,
  );
  const [currentExpiresAt, setCurrentExpiresAt] = useState<Date | null>(
    deliveryOtpExpiresAt,
  );
  const [replacementOtp, setReplacementOtp] = useState<string | null>(null);
  const [replacementExpiresAt, setReplacementExpiresAt] = useState<Date | null>(
    null,
  );
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const confirmationUrl = createWhatsAppDraftUrl(
    customerPhone,
    `Hello ${customerName}, delivery for invoice #${invoiceId} has been confirmed. Thank you for shopping with Famous Bag House!`,
  );

  async function handleVerify() {
    setIsLoading(true);
    setMessage("");
    try {
      const result = await verifyDeliveryOtp(invoiceId, otp);
      if (result.status === "success") {
        setDeliveredAt(
          result.deliveredAt?.toISOString() ?? new Date().toISOString(),
        );
        setOtp("");
        setReplacementOtp(null);
        return;
      }

      setMessage(
        result.attemptsRemaining === undefined
          ? result.message
          : `${result.message} ${result.attemptsRemaining} ${result.attemptsRemaining === 1 ? "attempt" : "attempts"
          } remaining.`,
      );
    } catch (error) {
      console.error("Unable to verify delivery OTP:", error);
      setMessage("Unable to verify delivery. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleReissue() {
    setIsLoading(true);
    setMessage("");
    try {
      const result = await reissueDeliveryOtp(invoiceId);
      if (result.status === "success" && result.otp && result.expiresAt) {
        setReplacementOtp(result.otp);
        setReplacementExpiresAt(result.expiresAt);
        setCurrentExpiresAt(result.expiresAt);
        setOtp("");
        return;
      }
      if (result.status === "error") setMessage(result.message);
    } catch (error) {
      console.error("Unable to reissue delivery OTP:", error);
      setMessage("Unable to generate a replacement code. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (deliveredAt) {
    return (
      <div className="w-full rounded-lg bg-secondary p-6 shadow-md flex flex-col items-center justify-between gap-4 text-center text-secondary-foreground sm:flex-row sm:text-left">
        <div className="w-full flex min-w-0 items-center gap-3">
          <CheckCircle2 className="size-10 shrink-0" />
          <div className="flex min-w-0 flex-col items-start gap-1">
            <p className="font-semibold text-sm sm:text-base text-card-foreground">
              Delivery confirmed
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {format(new Date(deliveredAt), "PPP 'at' p")}.
            </p>
          </div>
        </div>
        <a
          href={confirmationUrl}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({
            variant: "outline",
            className: "w-full gap-2 sm:w-auto",
          })}
        >
          Send Confirmation
          <Icons.whatsapp className="size-4" />
        </a>
      </div>
    );
  }

  const replacementShareUrl = replacementOtp
    ? createWhatsAppDraftUrl(
      customerPhone,
      `Hello ${customerName}, your delivery code for invoice #${invoiceId} is ${replacementOtp}. This code is valid until ${replacementExpiresAt ? format(replacementExpiresAt, "PPP") : "expiry"}. Please share it with the delivery person when your order arrives.`,
    )
    : null;

  return (
    <Card className="overflow-hidden border-primary/20 shadow-sm">
      <CardHeader className="gap-3 px-4 pb-4 pt-5 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Truck className="size-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle className="text-base sm:text-lg">
              Delivery verification
            </CardTitle>
            <CardDescription className="leading-relaxed">
              Enter the 6-digit code.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5 px-4 pb-5 sm:px-6 sm:pb-6 flex flex-col items-center">
        {currentExpiresAt && (
          <p className="rounded-md bg-muted/60 text-sm text-muted-foreground">
            Current code expires {format(currentExpiresAt, "PPP")}.
          </p>
        )}
        {message && (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/5 text-sm text-destructive"
          >
            {message}
          </p>
        )}
        <div className="flex flex-col gap-3 w-full">
          <div className="space-y-2 flex flex-col items-center justify-between">
            <p className="text-sm font-medium">6-digit delivery code</p>
            <InputOTP
              maxLength={6}
              value={otp}
              onChange={(value) => setOtp(value.replace(/\D/g, ""))}
              aria-label="6-digit delivery code"
              inputMode="numeric"
              pattern="^[0-9]+$"
            >
              <InputOTPGroup>
                {Array.from({ length: 6 }, (_, index) => (
                  <InputOTPSlot key={index} index={index} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row w-full">
            <Button
              onClick={handleVerify}
              disabled={isLoading || otp.length !== 6}
              className="w-full"
            >
              {isLoading && <Loader2 className="mr-2 size-4 animate-spin" />}
              Confirm delivery
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleReissue}
              disabled={isLoading}
              className="w-full"
            >
              <RefreshCw className="mr-2 size-4" />
              Regenerate delivery code
            </Button>
          </div>

        </div>
        <div className="text-center">
          <p className="mt-1 text-xs text-destructive">
            This invalidates the previous code. Use this if the customer needs
            the code resent or it has expired. Codes expire after 7 days and allow up to 5 attempts.
          </p>
        </div>
        {replacementOtp && replacementShareUrl && (
          <div className="space-y-3 rounded-lg border border-primary/20 bg-primary/5 p-3 sm:p-4">
            <p className="font-medium">Replacement code: {replacementOtp}</p>
            <p className="text-sm text-muted-foreground">
              This replaces the previous code and expires{" "}
              {replacementExpiresAt
                ? format(replacementExpiresAt, "PPP")
                : "in 7 days"}
              .
            </p>
            <a
              href={replacementShareUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({
                variant: "outline",
                className: "w-full gap-2 sm:w-auto",
              })}
            >
              <MessageCircle className="size-4" />
              Share new code on WhatsApp
            </a>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
