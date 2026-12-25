import { NextRequest, NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { randomUUID } from "crypto"
import { getSupabaseAdmin } from "@/lib/supabase"
import { planUpload } from "@/lib/upload-rules"

// Gives the signed-in user a one-time upload ticket for a path the server picks.
// The browser then uploads straight to Supabase with that ticket, so large files
// never pass through this server and nobody can write into another user's folder.
export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const plan = planUpload(body, userId, randomUUID())
  if (!plan.ok) return NextResponse.json({ error: plan.error }, { status: plan.status })

  try {
    const storage = getSupabaseAdmin().storage.from(plan.bucket)
    const { data, error } = await storage.createSignedUploadUrl(plan.path)
    if (error || !data) throw error ?? new Error("No upload ticket")

    const publicUrl = plan.isPublic ? storage.getPublicUrl(plan.path).data.publicUrl : null
    return NextResponse.json({ bucket: plan.bucket, path: data.path, token: data.token, publicUrl })
  } catch (err) {
    console.error("Upload ticket failed:", err)
    return NextResponse.json({ error: "Upload is not available right now" }, { status: 503 })
  }
}
