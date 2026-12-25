/**
 * Rules for file uploads. The server decides the bucket and the file path,
 * so a browser can never write over another user's files.
 * No imports, so it can be tested on its own.
 */

export type UploadKind = "avatar" | "resume" | "id"

interface KindRule {
  bucket: string
  maxBytes: number
  types: Record<string, string> // content type -> file extension
  isPublic: boolean
}

const MB = 1024 * 1024

export const UPLOAD_RULES: Record<UploadKind, KindRule> = {
  avatar: {
    bucket: "avatars",
    maxBytes: 5 * MB,
    types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" },
    isPublic: true,
  },
  resume: {
    bucket: "resumes",
    maxBytes: 10 * MB,
    types: { "application/pdf": "pdf" },
    isPublic: true,
  },
  // Government ID documents. Never public, never returned as a link.
  id: {
    bucket: "id-verification",
    maxBytes: 10 * MB,
    types: { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" },
    isPublic: false,
  },
}

export type UploadPlan =
  | { ok: true; kind: UploadKind; bucket: string; path: string; isPublic: boolean }
  | { ok: false; status: number; error: string }

function isKind(value: unknown): value is UploadKind {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(UPLOAD_RULES, value)
}

/**
 * Checks an upload request and picks where the file goes.
 * userId is the signed-in Clerk user id. randomId should be a fresh random id.
 */
export function planUpload(body: unknown, userId: string, randomId: string): UploadPlan {
  if (!body || typeof body !== "object") return { ok: false, status: 400, error: "Invalid request body" }
  const b = body as Record<string, unknown>

  if (!isKind(b.kind)) return { ok: false, status: 400, error: "Unknown upload type" }
  const rule = UPLOAD_RULES[b.kind]

  const contentType = typeof b.contentType === "string" ? b.contentType : ""
  const ext = Object.prototype.hasOwnProperty.call(rule.types, contentType) ? rule.types[contentType] : undefined
  if (!ext) return { ok: false, status: 415, error: "That file type is not allowed" }

  const size = b.size
  if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) {
    return { ok: false, status: 400, error: "Missing file size" }
  }
  if (size > rule.maxBytes) {
    return { ok: false, status: 413, error: `File must be under ${Math.round(rule.maxBytes / MB)}MB` }
  }

  // Clerk ids are letters, numbers and underscores. Refuse anything else so
  // the id can never add extra folders to the path.
  if (!/^[A-Za-z0-9_]+$/.test(userId)) return { ok: false, status: 400, error: "Invalid user" }
  if (!/^[A-Za-z0-9-]+$/.test(randomId)) return { ok: false, status: 500, error: "Invalid upload id" }

  return {
    ok: true,
    kind: b.kind,
    bucket: rule.bucket,
    path: `${userId}/${b.kind}-${randomId}.${ext}`,
    isPublic: rule.isPublic,
  }
}
