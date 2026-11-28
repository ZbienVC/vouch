// Uses a .ts import so node can run it without a build step. It is .mjs so next build, lint and tsc skip it.
// Run with: node --experimental-strip-types --test lib/otp.test.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { generateOtp, issueOtp, verifyOtp, MAX_ATTEMPTS, OTP_TTL_MS, LOCKOUT_MS } from "./otp.ts"

test("generateOtp gives 6 digits", () => {
  for (let i = 0; i < 200; i++) assert.match(generateOtp(), /^[1-9]\d{5}$/)
})

test("correct code verifies once", () => {
  const s = new Map()
  const c = issueOtp(s, "a@b.com", 0)
  assert.deepEqual(verifyOtp(s, "a@b.com", c, 1), { ok: true })
  assert.equal(verifyOtp(s, "a@b.com", c, 2).ok, false)
})

test("expired code is rejected", () => {
  const s = new Map()
  const c = issueOtp(s, "a@b.com", 0)
  assert.deepEqual(verifyOtp(s, "a@b.com", c, OTP_TTL_MS + 1), { ok: false, reason: "expired" })
})

test("locks out after 5 wrong tries, even with the right code", () => {
  const s = new Map()
  const c = issueOtp(s, "a@b.com", 0)
  const wrong = c === "123456" ? "654321" : "123456"
  for (let i = 1; i < MAX_ATTEMPTS; i++) assert.equal(verifyOtp(s, "a@b.com", wrong, i).reason, "invalid")
  assert.equal(verifyOtp(s, "a@b.com", wrong, 10).reason, "locked")
  assert.equal(verifyOtp(s, "a@b.com", c, 11).reason, "locked")
  // new code request cannot clear the lockout
  issueOtp(s, "a@b.com", 12)
  assert.equal(verifyOtp(s, "a@b.com", c, 13).reason, "locked")
  // after lockout ends, a fresh code works
  const c2 = issueOtp(s, "a@b.com", 10 + LOCKOUT_MS + 1)
  assert.equal(verifyOtp(s, "a@b.com", c2, 10 + LOCKOUT_MS + 2).ok, true)
})
