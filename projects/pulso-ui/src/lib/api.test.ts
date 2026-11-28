import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from './api'
import { useAccess } from './access'

function jsonResponse(body: unknown, init: { status?: number; etag?: string } = {}) {
  const headers = new Headers({ 'Content-Type': 'application/json' })
  if (init.etag) headers.set('ETag', init.etag)
  return new Response(JSON.stringify(body), { status: init.status ?? 200, headers })
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete window.RIVECT
  })

  it('envía CSRF, JSON y If-Match cuando hay etag', async () => {
    window.RIVECT = { id: 'u1', csrf: 'csrf-test', access: 'editor' }
    const fetchMock = vi.fn(async () => jsonResponse({ saved: true }, { etag: '"v2"' }))
    vi.stubGlobal('fetch', fetchMock)

    const r = await api<{ saved: boolean }>('/api/workspace', { method: 'PUT', body: { data: {} }, etag: '"v1"' })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/workspace')
    expect(init.method).toBe('PUT')
    expect(init.credentials).toBe('same-origin')
    const headers = init.headers as Record<string, string>
    expect(headers['X-CSRF-Token']).toBe('csrf-test')
    expect(headers['Content-Type']).toBe('application/json')
    expect(headers['If-Match']).toBe('"v1"')
    expect(init.body).toBe(JSON.stringify({ data: {} }))
    expect(r).toEqual({ data: { saved: true }, etag: '"v2"', status: 200 })
  })

  it('no envía If-Match sin etag', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ exists: false }))
    vi.stubGlobal('fetch', fetchMock)

    const r = await api<{ exists: boolean }>('/api/workspace')

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect((init.headers as Record<string, string>)['If-Match']).toBeUndefined()
    expect(init.method).toBe('GET')
    expect(r.etag).toBeNull()
    expect(r.status).toBe(200)
  })

  it('lanza ApiError con status 412 y el cuerpo del servidor en data', async () => {
    const body = { error: 'Otro dispositivo guardó cambios.', conflict: true }
    vi.stubGlobal('fetch', vi.fn(async () => jsonResponse(body, { status: 412 })))

    const err = await api('/api/workspace', { method: 'PUT', body: {}, etag: '"old"' }).catch((e: unknown) => e)

    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).status).toBe(412)
    expect((err as ApiError).data).toEqual(body)
    expect((err as ApiError).message).toBe('Otro dispositivo guardó cambios.')
  })
})

describe('useAccess', () => {
  afterEach(() => {
    delete window.RIVECT
  })

  it('sin RIVECT (desarrollo local) es editor', () => {
    expect(useAccess()).toEqual({ canEdit: true, access: 'editor' })
  })

  it('respeta access=viewer de la sesión', () => {
    window.RIVECT = { id: 'u1', csrf: 'c', access: 'viewer' }
    expect(useAccess()).toEqual({ canEdit: false, access: 'viewer' })
  })
})
