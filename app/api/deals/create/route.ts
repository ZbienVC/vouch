import { NextRequest, NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import prisma from "@/lib/prisma"
import { z } from "zod"
import { MAX_DEAL_CENTS, MIN_DEAL_CENTS, checkDealCreate, isSampleRequestId, splitDealAmount } from "@/lib/deal-rules"

const createDealSchema = z.object({
  requestId: z.string().min(1),
  agreedPriceCents: z.number().int().min(MIN_DEAL_CENTS).max(MAX_DEAL_CENTS),
})

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    include: { referrerProfile: true },
  })

  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const parsed = createDealSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 422 })
  }

  const { requestId, agreedPriceCents } = parsed.data

  // Sample requests (ids starting with "req-") used to create a real deal row
  // where the referrer was also the seeker. Refuse them before touching the DB.
  if (isSampleRequestId(requestId)) {
    const check = checkDealCreate({ userId: user.id, hasReferrerProfile: Boolean(user.referrerProfile), requestId })
    if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status })
  }

  const request = await prisma.request.findUnique({
    where: { id: requestId },
    include: { seeker: { include: { user: true } } },
  })

  if (!request || request.status !== "open") {
    return NextResponse.json({ error: "Request not found or no longer available" }, { status: 404 })
  }

  const check = checkDealCreate({
    userId: user.id,
    hasReferrerProfile: Boolean(user.referrerProfile),
    requestId,
    requestSeekerUserId: request.seeker.user.id,
  })
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status })

  const { platformFeeCents, referrerPayoutCents } = splitDealAmount(agreedPriceCents)

  const [deal] = await prisma.$transaction([
    prisma.deal.create({
      data: {
        requestId,
        seekerId: request.seeker.user.id,
        referrerId: user.id,
        agreedPriceCents,
        platformFeeCents,
        referrerPayoutCents,
        status: "pending_payment",
      },
    }),
    prisma.request.update({
      where: { id: requestId },
      data: { status: "matched" },
    }),
  ])

  return NextResponse.json({ dealId: deal.id }, { status: 201 })
}