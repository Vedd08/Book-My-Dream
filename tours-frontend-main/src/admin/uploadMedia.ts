type Api = (url: string, options?: RequestInit) => Promise<Response>

/** Uploads a photo or video straight to Vercel Blob and returns its URL. */
export async function uploadMedia(api: Api, file: File): Promise<string> {
  // This one endpoint runs on Vercel, on the website's own domain (api/upload-token.js).
  const res = await api(`${window.location.origin}/api/upload-token`, {
    method: 'POST',
    body: JSON.stringify({ filename: file.name }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Upload failed')

  // Loaded on demand so visitors never download the upload code.
  const { put } = await import('@vercel/blob/client')
  const blob = await put(data.pathname, file, {
    access: 'public',
    token: data.token,
    multipart: file.size > 10 * 1024 * 1024,
  })
  return blob.url
}
