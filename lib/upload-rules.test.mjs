// It is .mjs so next build, lint and tsc skip it.
// Run with: node --experimental-strip-types --test lib/upload-rules.test.mjs
import { test } from "node:test"
import assert from "node:assert/strict"
import { planUpload } from "./upload-rules.ts"

const user = "user_2abcDEF123"
const rid = "3f2b1c9e-1111-4222-8333-444455556666"

test("avatar goes to the user's own folder with a server-made name", () => {
  const plan = planUpload({ kind: "avatar", contentType: "image/png", size: 1000 }, user, rid)
  assert.deepEqual(plan, {
    ok: true,
    kind: "avatar",
    bucket: "avatars",
    path: `${user}/avatar-${rid}.png`,
    isPublic: true,
  })
})

test("ID documents are never public", () => {
  const plan = planUpload({ kind: "id", contentType: "application/pdf", size: 2000 }, user, rid)
  assert.equal(plan.ok, true)
  assert.equal(plan.bucket, "id-verification")
  assert.equal(plan.isPublic, false)
})

test("the browser cannot pick the path or file name", () => {
  const plan = planUpload(
    { kind: "resume", contentType: "application/pdf", size: 10, path: "someone_else/resume.pdf", name: "../x.pdf" },
    user,
    rid
  )
  assert.equal(plan.ok, true)
  assert.equal(plan.path, `${user}/resume-${rid}.pdf`)
})

test("unknown kinds and file types are refused", () => {
  assert.equal(planUpload({ kind: "secrets", contentType: "image/png", size: 1 }, user, rid).ok, false)
  assert.equal(planUpload({ kind: "toString", contentType: "image/png", size: 1 }, user, rid).ok, false)
  assert.equal(planUpload({ kind: "resume", contentType: "image/png", size: 1 }, user, rid).status, 415)
  assert.equal(planUpload({ kind: "avatar", contentType: "text/html", size: 1 }, user, rid).status, 415)
})

test("size limits are checked", () => {
  assert.equal(planUpload({ kind: "avatar", contentType: "image/png", size: 6 * 1024 * 1024 }, user, rid).status, 413)
  assert.equal(planUpload({ kind: "avatar", contentType: "image/png", size: 0 }, user, rid).status, 400)
  assert.equal(planUpload({ kind: "avatar", contentType: "image/png" }, user, rid).status, 400)
})

test("odd user ids are refused", () => {
  assert.equal(planUpload({ kind: "avatar", contentType: "image/png", size: 1 }, "../evil", rid).ok, false)
  assert.equal(planUpload({ kind: "avatar", contentType: "image/png", size: 1 }, "a/b", rid).ok, false)
})

test("bad bodies are refused", () => {
  assert.equal(planUpload(null, user, rid).ok, false)
  assert.equal(planUpload("avatar", user, rid).ok, false)
})
