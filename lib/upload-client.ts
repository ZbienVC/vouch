import { getSupabase } from "@/lib/supabase"
import type { UploadKind } from "@/lib/upload-rules"

interface UploadTicket {
  bucket: string
  path: string
  token: string
  publicUrl: string | null
}

/**
 * Uploads a file for the signed-in user. The server picks where it goes and
 * hands back a one-time ticket. Returns the public link for avatars and
 * resumes, and null for private files like ID documents.
 */
export async function uploadFile(kind: UploadKind, file: File): Promise<string | null> {
  const res = await fetch("/api/uploads/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, contentType: file.type, size: file.size }),
  })
  const data = (await res.json().catch(() => ({}))) as Partial<UploadTicket> & { error?: string }
  if (!res.ok || !data.bucket || !data.path || !data.token) {
    throw new Error(data.error ?? "Upload failed")
  }

  const { error } = await getSupabase()
    .storage.from(data.bucket)
    .uploadToSignedUrl(data.path, data.token, file, { contentType: file.type })
  if (error) throw error

  return data.publicUrl ?? null
}
