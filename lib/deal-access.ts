/**
 * Who may open a deal page. Only the two people in the deal (the seeker who
 * pays and the referrer who gets paid) can see its names, price and payout.
 * No imports, so it can be tested on its own.
 */
export interface DealParties {
  seekerId: string
  referrerId: string
}

export function canViewDeal(viewerId: string | null | undefined, deal: DealParties | null | undefined): boolean {
  if (!viewerId || !deal) return false
  return viewerId === deal.seekerId || viewerId === deal.referrerId
}
