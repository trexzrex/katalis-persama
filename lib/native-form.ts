const maxFormBytes = 4096

export async function readForm(request: Request) {
  // Native forms use URL encoding. Cap actual bytes, not a supplied length.
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return null
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder()
  let size = 0
  let body = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return new URLSearchParams(body + decoder.decode())
      size += value.byteLength
      if (size > maxFormBytes) {
        void reader.cancel().catch(() => {})
        return null
      }
      body += decoder.decode(value, { stream: true })
    }
  } catch {
    return null
  } finally {
    reader.releaseLock()
  }
}

export function field(form: URLSearchParams | null, name: string) {
  const values = form?.getAll(name)
  return values?.length === 1 ? values[0] : ''
}
