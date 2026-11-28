import "server-only"

import { createHmac, randomInt, timingSafeEqual } from "node:crypto"
import { env } from "@/env.mjs"

export const DELIVERY_OTP_TTL_MS = 7 * 24 * 60 * 60 * 1000
export const MAX_DELIVERY_OTP_ATTEMPTS = 5

export function createDeliveryOtp() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0")
}

export function hashDeliveryOtp(otp: string) {
  return createHmac("sha256", env.AUTH_SECRET)
    .update(otp)
    .digest("hex")
}

export function isDeliveryOtpValid(otp: string, hash: string) {
  const actual = Buffer.from(hashDeliveryOtp(otp), "hex")
  const expected = Buffer.from(hash, "hex")
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}
