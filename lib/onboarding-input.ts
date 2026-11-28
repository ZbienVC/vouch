/**
 * Checks the body sent to /api/onboarding/complete before it is saved.
 * No imports, so it can be tested on its own.
 */

export type UserTypeInput = "seeker" | "referrer" | "both"

export interface OnboardingInput {
  userType?: UserTypeInput
  fullName: string | null
  avatarUrl: string | null
  linkedinUrl: string | null
  location: string | null
  resumeUrl: string | null
}

export type OnboardingParse =
  | { ok: true; data: OnboardingInput }
  | { ok: false; error: string }

const USER_TYPES: UserTypeInput[] = ["seeker", "referrer", "both"]
const LINKEDIN_PREFIX = "https://www.linkedin.com/in/"

function optionalText(value: unknown, max: number): string | null | undefined {
  if (value === undefined || value === null || value === "") return null
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  if (trimmed.length > max) return undefined
  return trimmed || null
}

// Only plain https links are stored. This blocks "javascript:" and "data:"
// links that could run code when another page shows them as a link.
function optionalHttpsUrl(value: unknown, max = 2048): string | null | undefined {
  const text = optionalText(value, max)
  if (text === null || text === undefined) return text
  try {
    const url = new URL(text)
    return url.protocol === "https:" ? url.toString() : undefined
  } catch {
    return undefined
  }
}

export function parseOnboardingInput(body: unknown): OnboardingParse {
  if (!body || typeof body !== "object") return { ok: false, error: "Invalid request body" }
  const b = body as Record<string, unknown>

  let userType: UserTypeInput | undefined
  if (b.userType !== undefined && b.userType !== null && b.userType !== "") {
    if (!USER_TYPES.includes(b.userType as UserTypeInput)) return { ok: false, error: "Invalid account type" }
    userType = b.userType as UserTypeInput
  }

  const fullName = optionalText(b.fullName, 120)
  if (fullName === undefined) return { ok: false, error: "Name must be 120 characters or less" }

  const location = optionalText(b.location, 200)
  if (location === undefined) return { ok: false, error: "Location must be 200 characters or less" }

  const avatarUrl = optionalHttpsUrl(b.avatarUrl)
  if (avatarUrl === undefined) return { ok: false, error: "Invalid photo link" }

  const resumeUrl = optionalHttpsUrl(b.resumeUrl)
  if (resumeUrl === undefined) return { ok: false, error: "Invalid resume link" }

  const linkedinUrl = optionalHttpsUrl(b.linkedinUrl, 300)
  if (linkedinUrl === undefined || (linkedinUrl && !linkedinUrl.startsWith(LINKEDIN_PREFIX))) {
    return { ok: false, error: "LinkedIn link must look like https://www.linkedin.com/in/your-name" }
  }

  return { ok: true, data: { userType, fullName, avatarUrl, linkedinUrl, location, resumeUrl } }
}
