"use server"

import { auth } from "@/auth"
import { db } from "@/lib/db"
import {
  createDeliveryOtp,
  DELIVERY_OTP_TTL_MS,
  hashDeliveryOtp,
  isDeliveryOtpValid,
  MAX_DELIVERY_OTP_ATTEMPTS,
} from "@/lib/delivery-otp"
import { revalidatePath } from "next/cache"

type DeliveryActionResult =
  | { status: "success"; deliveredAt?: Date; otp?: string; expiresAt?: Date }
  | {
      status: "error"
      code?: "invalid" | "expired" | "locked" | "not-found" | "unauthorized"
      message: string
      attemptsRemaining?: number
    }

export async function verifyDeliveryOtp(
  invoiceId: number,
  otp: string,
): Promise<DeliveryActionResult> {
  try {
    const session = await auth()
    if (!session?.user) {
      return {
        status: "error",
        code: "unauthorized",
        message: "Please sign in to verify delivery.",
      }
    }
    if (!Number.isSafeInteger(invoiceId) || invoiceId < 1 || !/^\d{6}$/.test(otp)) {
      return { status: "error", code: "invalid", message: "Enter the 6-digit delivery code." }
    }

    const invoice = await db.invoice.findUnique({
      where: { id: invoiceId },
      select: {
        deliveryRequired: true,
        deliveredAt: true,
        deliveryOtpHash: true,
        deliveryOtpExpiresAt: true,
        deliveryOtpAttempts: true,
      },
    })

    if (!invoice) {
      return { status: "error", code: "not-found", message: "Invoice not found." }
    }
    if (!invoice.deliveryRequired) {
      return { status: "error", message: "Delivery is not required for this invoice." }
    }
    if (invoice.deliveredAt) {
      return { status: "success", deliveredAt: invoice.deliveredAt }
    }
    if (invoice.deliveryOtpAttempts >= MAX_DELIVERY_OTP_ATTEMPTS) {
      return {
        status: "error",
        code: "locked",
        message: "Too many incorrect attempts. Generate a replacement code to continue.",
      }
    }
    if (
      !invoice.deliveryOtpHash ||
      !invoice.deliveryOtpExpiresAt ||
      invoice.deliveryOtpExpiresAt <= new Date()
    ) {
      return {
        status: "error",
        code: "expired",
        message: "This delivery code has expired. Generate a replacement code.",
      }
    }

    if (!isDeliveryOtpValid(otp, invoice.deliveryOtpHash)) {
      const attempt = await db.invoice.updateMany({
        where: {
          id: invoiceId,
          deliveredAt: null,
          deliveryOtpHash: invoice.deliveryOtpHash,
          deliveryOtpExpiresAt: { gt: new Date() },
          deliveryOtpAttempts: { lt: MAX_DELIVERY_OTP_ATTEMPTS },
        },
        data: { deliveryOtpAttempts: { increment: 1 } },
      })

      if (attempt.count === 0) {
        return {
          status: "error",
          code: "locked",
          message: "Too many incorrect attempts. Generate a replacement code to continue.",
        }
      }

      const attemptsRemaining = Math.max(
        0,
        MAX_DELIVERY_OTP_ATTEMPTS - invoice.deliveryOtpAttempts - 1,
      )
      return {
        status: "error",
        code: attemptsRemaining === 0 ? "locked" : "invalid",
        message:
          attemptsRemaining === 0
            ? "Too many incorrect attempts. Generate a replacement code to continue."
            : "That code is incorrect. Please try again.",
        attemptsRemaining,
      }
    }

    const deliveredAt = new Date()
    const result = await db.invoice.updateMany({
      where: {
        id: invoiceId,
        deliveredAt: null,
        deliveryOtpHash: invoice.deliveryOtpHash,
        deliveryOtpExpiresAt: { gt: new Date() },
        deliveryOtpAttempts: { lt: MAX_DELIVERY_OTP_ATTEMPTS },
      },
      data: {
        deliveredAt,
        deliveryOtpHash: null,
        deliveryOtpExpiresAt: null,
      },
    })

    if (result.count === 0) {
      return {
        status: "error",
        message: "The delivery code was already used or replaced. Refresh the invoice and try again.",
      }
    }

    revalidatePath(`/dashboard/view-invoice/${invoiceId}`)
    revalidatePath("/dashboard/invoices")
    return { status: "success", deliveredAt }
  } catch (error) {
    console.error("Error verifying invoice delivery:", error)
    return { status: "error", message: "Unable to verify delivery. Please try again." }
  }
}

export async function reissueDeliveryOtp(
  invoiceId: number,
): Promise<DeliveryActionResult> {
  try {
    const session = await auth()
    if (!session?.user) {
      return {
        status: "error",
        code: "unauthorized",
        message: "Please sign in to manage delivery codes.",
      }
    }
    if (!Number.isSafeInteger(invoiceId) || invoiceId < 1) {
      return { status: "error", code: "not-found", message: "Invoice not found." }
    }

    const invoice = await db.invoice.findUnique({
      where: { id: invoiceId },
      select: { deliveryRequired: true, deliveredAt: true },
    })
    if (!invoice) {
      return { status: "error", code: "not-found", message: "Invoice not found." }
    }
    if (!invoice.deliveryRequired || invoice.deliveredAt) {
      return { status: "error", message: "A new code cannot be issued for this invoice." }
    }

    const otp = createDeliveryOtp()
    const expiresAt = new Date(Date.now() + DELIVERY_OTP_TTL_MS)
    const updated = await db.invoice.updateMany({
      where: { id: invoiceId, deliveryRequired: true, deliveredAt: null },
      data: {
        deliveryOtpHash: hashDeliveryOtp(otp),
        deliveryOtpExpiresAt: expiresAt,
        deliveryOtpAttempts: 0,
      },
    })

    if (updated.count === 0) {
      return { status: "error", message: "This invoice has already been delivered." }
    }

    revalidatePath(`/dashboard/view-invoice/${invoiceId}`)
    return { status: "success", otp, expiresAt }
  } catch (error) {
    console.error("Error issuing invoice delivery code:", error)
    return { status: "error", message: "Unable to issue a new code. Please try again." }
  }
}
