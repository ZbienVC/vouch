// It is .mjs so next build, lint and tsc skip it.
// Run with: node --experimental-strip-types --test lib/deal-access.test.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { canViewDeal } from "./deal-access.ts"

const deal = { seekerId: "seeker-1", referrerId: "referrer-1" }

test("the seeker can view the deal", () => {
  assert.equal(canViewDeal("seeker-1", deal), true)
})

test("the referrer can view the deal", () => {
  assert.equal(canViewDeal("referrer-1", deal), true)
})

test("any other signed-in user cannot", () => {
  assert.equal(canViewDeal("someone-else", deal), false)
})

test("a user with no database row cannot", () => {
  assert.equal(canViewDeal(undefined, deal), false)
  assert.equal(canViewDeal(null, deal), false)
  assert.equal(canViewDeal("", deal), false)
})

test("a missing deal cannot be viewed", () => {
  assert.equal(canViewDeal("seeker-1", null), false)
})
