import { NextRequest, NextResponse } from "next/server"
import { issueOtp, otpStore } from "@/lib/otp"

interface SendOtpBody {
  email: string
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as SendOtpBody
  const { email } = body

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 })
  }

  // TODO: email the code to the user. It is deliberately never logged.
  issueOtp(otpStore, email)

  return NextResponse.json({ success: true })
}