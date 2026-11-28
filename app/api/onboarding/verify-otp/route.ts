import { NextRequest, NextResponse } from "next/server"
import { verifyOtp, otpStore } from "@/lib/otp"

interface VerifyOtpBody {
  email: string
  otp: string
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as VerifyOtpBody
  const { email, otp } = body

  if (!email || !otp) {
    return NextResponse.json({ error: "Missing email or otp" }, { status: 400 })
  }

  const result = verifyOtp(otpStore, email, String(otp))
  if (!result.ok) {
    if (result.reason === "locked") {
      return NextResponse.json(
        { error: "Too many wrong tries. Please wait 15 minutes and request a new code.", code: "OTP_LOCKED" },
        { status: 429 }
      )
    }
    const error =
      result.reason === "expired" ? "Code has expired"
      : result.reason === "missing" ? "No code found for this email"
      : "Invalid code"
    return NextResponse.json({ error, code: "INVALID_OTP" }, { status: 400 })
  }

  return NextResponse.json({ success: true })
}