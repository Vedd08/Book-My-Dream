type Api = (url: string, options?: RequestInit) => Promise<Response>

/** Uploads a photo or video straight to Cloudinary and returns its URL. */
export async function uploadMedia(api: Api, file: File): Promise<string> {
  const signed = await api('/api/admin/upload/signature', { method: 'POST' })
  const data = await signed.json().catch(() => ({}))
  if (!signed.ok) throw new Error(data.error || 'Upload failed')

  const form = new FormData()
  Object.entries(data.fields).forEach(([key, value]) => form.append(key, String(value)))
  form.append('file', file)

  const res = await fetch(`https://api.cloudinary.com/v1_1/${data.cloudName}/auto/upload`, { method: 'POST', body: form })
  const result = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(result.error?.message || 'Upload failed')
  return result.secure_url
}
