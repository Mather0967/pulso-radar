/**
 * Cliente de la API del Worker (/api/*). Replica los headers de src/sync.mjs:
 * JSON en el cuerpo, CSRF de la sesión (window.RIVECT.csrf) y same-origin.
 * El control de conflictos usa ETag: si viene `etag`, se envía como If-Match.
 */
export class ApiError extends Error {
  status: number
  data: unknown

  constructor(message: string, status: number, data: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export type ApiInit = {
  method?: string
  body?: unknown
  etag?: string | null
  signal?: AbortSignal
}

export type ApiResult<T> = { data: T; etag: string | null; status: number }

export async function api<T>(path: string, init: ApiInit = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {}
  const hasBody = init.body !== undefined
  if (hasBody) headers['Content-Type'] = 'application/json'
  const csrf = typeof window !== 'undefined' ? window.RIVECT?.csrf : undefined
  if (csrf) headers['X-CSRF-Token'] = csrf
  if (init.etag) headers['If-Match'] = init.etag

  const res = await fetch(path, {
    method: init.method ?? 'GET',
    headers,
    credentials: 'same-origin',
    signal: init.signal,
    body: hasBody ? JSON.stringify(init.body) : undefined,
  })

  let data: unknown = null
  try {
    data = await res.json()
  } catch {
    data = null
  }

  if (!res.ok) {
    const message =
      typeof data === 'object' && data !== null && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : 'No se pudo completar la operación.'
    throw new ApiError(message, res.status, data)
  }

  return { data: data as T, etag: res.headers.get('ETag'), status: res.status }
}
