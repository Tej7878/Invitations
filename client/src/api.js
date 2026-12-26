const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')

export async function apiText(path, body) {
  const headers =
    typeof body === 'string'
      ? { 'Content-Type': 'application/json' }
      : body instanceof Uint8Array
        ? { 'Content-Type': 'application/pdf' }
        : undefined
  const res = await fetch(`${API_BASE}/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers,
    body
  })
  if (!res.ok) throw new Error(await res.text())
  return res.text()
}

export async function apiJson(path, body) {
  const res = await fetch(`${API_BASE}/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })
  if (!res.ok) throw new Error(await res.text())
  const ct = res.headers.get('content-type') || ''
  if (!ct.includes('application/json')) {
    throw new Error('Backend server is not connected')
  }
  return res.json()
}

export async function fetchFileBytes(file) {
  let res = await fetch(`${API_BASE}/api/files/${encodeURIComponent(file)}`)
  const ct = res.headers.get('content-type') || ''
  if ((!res.ok || ct.includes('text/html')) && /^sample\d+\.pdf$/.test(file)) {
    res = await fetch(`/${encodeURIComponent(file)}`)
  }
  if (!res.ok) throw new Error(await res.text())
  return new Uint8Array(await res.arrayBuffer())
}

export async function uploadBatchPdf(folder, filename, bytes) {
  const res = await fetch(
    `${API_BASE}/api/batch/${encodeURIComponent(folder)}/pdf?filename=${encodeURIComponent(filename)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/pdf'
      },
      body: bytes
    }
  )
  if (!res.ok) throw new Error(await res.text())
  return res.text()
}
