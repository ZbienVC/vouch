/**
 * Money and eligibility rules for creating a deal. No imports, so it can be
 * tested on its own.
 */

// Same floor as a listing (see app/api/listings/create/route.ts).
export const MIN_DEAL_CENTS = 2500
// A ceiling so a typo or a bad request cannot create a giant deal.
export const MAX_DEAL_CENTS = 1_000_000
export const PLATFORM_FEE_RATE = 0.1

export function splitDealAmount(agreedPriceCents: number) {
  const platformFeeCents = Math.round(agreedPriceCents * PLATFORM_FEE_RATE)
  return { platformFeeCents, referrerPayoutCents: agreedPriceCents - platformFeeCents }
}

// Ids that start with "req-" come from the sample list in app/api/requests.
export function isSampleRequestId(requestId: string): boolean {
  return requestId.startsWith("req-")
}

export type DealCheck =
  | { ok: true }
  | { ok: false; status: number; error: string }

export function checkDealCreate(input: {
  userId: string
  hasReferrerProfile: boolean
  requestId: string
  requestSeekerUserId?: string | null
}): DealCheck {
  if (!input.hasReferrerProfile) {
    return { ok: false, status: 403, error: "Only referrers can offer a deal" }
  }
  if (isSampleRequestId(input.requestId)) {
    return { ok: false, status: 404, error: "This is a sample request and cannot be booked" }
  }
  if (input.requestSeekerUserId && input.requestSeekerUserId === input.userId) {
    return { ok: false, status: 400, error: "You cannot make a deal on your own request" }
  }
  return { ok: true }
}
