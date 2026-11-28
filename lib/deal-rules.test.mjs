// It is .mjs so next build, lint and tsc skip it.
// Run with: node --experimental-strip-types --test lib/deal-rules.test.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { checkDealCreate, splitDealAmount, isSampleRequestId, MIN_DEAL_CENTS, MAX_DEAL_CENTS } from "./deal-rules.ts"

const base = { userId: "u1", hasReferrerProfile: true, requestId: "8b0c-real-uuid", requestSeekerUserId: "u2" }

test("a referrer can offer on someone else's request", () => {
  assert.deepEqual(checkDealCreate(base), { ok: true })
})

test("a seeker with no referrer profile is refused", () => {
  const r = checkDealCreate({ ...base, hasReferrerProfile: false })
  assert.equal(r.ok, false)
  assert.equal(r.status, 403)
})

test("sample requests no longer create real deal rows", () => {
  assert.equal(isSampleRequestId("req-001"), true)
  const r = checkDealCreate({ ...base, requestId: "req-001", requestSeekerUserId: undefined })
  assert.equal(r.ok, false)
  assert.equal(r.status, 404)
})

test("you cannot make a deal with yourself", () => {
  const r = checkDealCreate({ ...base, requestSeekerUserId: "u1" })
  assert.equal(r.ok, false)
  assert.equal(r.status, 400)
})

test("fee is 10 percent and fee plus payout equals the price", () => {
  assert.deepEqual(splitDealAmount(30000), { platformFeeCents: 3000, referrerPayoutCents: 27000 })
  for (const c of [MIN_DEAL_CENTS, 2555, 12345, MAX_DEAL_CENTS]) {
    const { platformFeeCents, referrerPayoutCents } = splitDealAmount(c)
    assert.equal(platformFeeCents + referrerPayoutCents, c)
  }
})

test("only ids that start with req- count as sample requests", () => {
  assert.equal(isSampleRequestId("req-005"), true)
  assert.equal(isSampleRequestId("8b0c-real-uuid"), false)
  assert.equal(isSampleRequestId("mock-req-1"), false)
})
