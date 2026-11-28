// It is .mjs so next build, lint and tsc skip it.
// Run with: node --experimental-strip-types --test lib/onboarding-input.test.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { parseOnboardingInput } from "./onboarding-input.ts"

const good = {
  userType: "both",
  fullName: "  Pat Example ",
  avatarUrl: "https://abc.supabase.co/storage/v1/object/public/avatars/u1/me.png",
  linkedinUrl: "https://www.linkedin.com/in/pat-example",
  location: "New York, NY",
  resumeUrl: "",
}

test("a normal onboarding body passes and is trimmed", () => {
  const r = parseOnboardingInput(good)
  assert.equal(r.ok, true)
  assert.equal(r.data.fullName, "Pat Example")
  assert.equal(r.data.resumeUrl, null)
  assert.equal(r.data.userType, "both")
})

test("empty optional fields become null", () => {
  const r = parseOnboardingInput({ userType: "seeker" })
  assert.equal(r.ok, true)
  assert.deepEqual(r.data, { userType: "seeker", fullName: null, avatarUrl: null, linkedinUrl: null, location: null, resumeUrl: null })
})

test("an unknown account type is refused", () => {
  assert.equal(parseOnboardingInput({ ...good, userType: "admin" }).ok, false)
})

test("javascript and data links are refused", () => {
  assert.equal(parseOnboardingInput({ ...good, avatarUrl: "javascript:alert(1)" }).ok, false)
  assert.equal(parseOnboardingInput({ ...good, resumeUrl: "data:text/html,hi" }).ok, false)
  assert.equal(parseOnboardingInput({ ...good, resumeUrl: "http://plain-http.example/r.pdf" }).ok, false)
})

test("LinkedIn must be a linkedin.com/in link", () => {
  assert.equal(parseOnboardingInput({ ...good, linkedinUrl: "https://evil.example/in/x" }).ok, false)
  assert.equal(parseOnboardingInput({ ...good, linkedinUrl: "https://www.linkedin.com.evil.example/in/x" }).ok, false)
})

test("over-long text and non-object bodies are refused", () => {
  assert.equal(parseOnboardingInput({ ...good, fullName: "x".repeat(121) }).ok, false)
  assert.equal(parseOnboardingInput({ ...good, fullName: 42 }).ok, false)
  assert.equal(parseOnboardingInput(null).ok, false)
  assert.equal(parseOnboardingInput("hi").ok, false)
})
