import { randomInt, timingSafeEqual } from "crypto"

export const OTP_TTL_MS = 10 * 60 * 1000
export const MAX_ATTEMPTS = 5
export const LOCKOUT_MS = 15 * 60 * 1000

export interface OtpEntry {
  otp: string
  expiresAt: number
  attempts: number
  lockedUntil: number
}

export type OtpStore = Map<string, OtpEntry>

declare global {
  // eslint-disable-next-line no-var
  var __otpStore: OtpStore | undefined
}

// Shared across module reloads in dev
export const otpStore: OtpStore =
  global.__otpStore ?? (global.__otpStore = new Map<string, OtpEntry>())

export function generateOtp(): string {
  return randomInt(100000, 1000000).toString()
}

export function issueOtp(store: OtpStore, email: string, now = Date.now()): string {
  const existing = store.get(email)
  // Do not let a new code reset an active lockout.
  if (existing && existing.lockedUntil > now) return existing.otp
  const otp = generateOtp()
  store.set(email, { otp, expiresAt: now + OTP_TTL_MS, attempts: 0, lockedUntil: 0 })
  return otp
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "missing" | "expired" | "invalid" | "locked" }

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

export function verifyOtp(
  store: OtpStore,
  email: string,
  otp: string,
  now = Date.now()
): VerifyResult {
  const entry = store.get(email)
  if (!entry) return { ok: false, reason: "missing" }
  if (entry.lockedUntil > now) return { ok: false, reason: "locked" }
  if (now > entry.expiresAt) {
    store.delete(email)
    return { ok: false, reason: "expired" }
  }
  if (!safeEqual(entry.otp, String(otp))) {
    entry.attempts += 1
    if (entry.attempts >= MAX_ATTEMPTS) {
      entry.lockedUntil = now + LOCKOUT_MS
      entry.expiresAt = Math.max(entry.expiresAt, entry.lockedUntil)
    }
    return { ok: false, reason: entry.attempts >= MAX_ATTEMPTS ? "locked" : "invalid" }
  }
  store.delete(email)
  return { ok: true }
}
