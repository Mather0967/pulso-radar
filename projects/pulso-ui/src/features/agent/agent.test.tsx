import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import type { Company, Workspace } from '@/data/types'
import { emptyWorkspace } from '@/data/workspace'
import { clearGeminiKey } from '@/lib/geminiKey'

const mocks = vi.hoisted(() => ({
  api: vi.fn(),
  state: null as unknown as Workspace,
}))

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return { ...actual, api: mocks.api }
})
vi.mock('@/data/store', () => ({ usePulso: () => ({ state: mocks.state, dispatch: vi.fn() }) }))
vi.mock('sonner', () => ({ toast: vi.fn() }))

// TextReveal consulta IntersectionObserver; en jsdom no existe, así que el título queda «en vista».
vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>()
  return { ...actual, useInView: () => true }
})

import AgentView from './index'

const KEY = 'AIzaSyTESTKEY-0123456789abcdef'

const company: Company = { id: 'sol', name: 'Panadería Sol', sector: 'bakery', city: 'Rivera', website: 'https://sol.example' }

function setup(serverConfigured = false) {
  mocks.api.mockImplementation(async (path: string) => {
    if (path === '/api/ai/status') {
      return {
        data: serverConfigured
          ? { configured: true, provider: 'groq', model: 'gpt-oss' }
          : { configured: false, provider: null, model: null },
        etag: null,
        status: 200,
      }
    }
    if (path === '/api/agent/state') {
      return { data: { available: true, runs: [] }, etag: null, status: 200 }
    }
    throw new Error(`ruta inesperada: ${path}`)
  })
}

describe('AgentView', () => {
  beforeEach(() => {
    clearGeminiKey()
    mocks.api.mockReset()
    mocks.state = { ...emptyWorkspace(), portfolio: { ...emptyWorkspace().portfolio, companies: [company] } }
    window.history.replaceState(null, '', '#/agent')
    window.localStorage.clear()
    window.sessionStorage.clear()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('la clave de Gemini no va a localStorage ni a sessionStorage', async () => {
    setup()
    const localSet = vi.spyOn(Storage.prototype, 'setItem')
    render(<AgentView />)

    const input = (await screen.findByLabelText('Clave temporal de Gemini (opcional)')) as HTMLInputElement
    fireEvent.change(input, { target: { value: KEY } })

    expect(screen.getByText('Gemini listo durante esta pestaña')).toBeTruthy()
    expect(localSet).not.toHaveBeenCalled()
    expect(JSON.stringify({ ...window.localStorage })).not.toContain(KEY)
    expect(JSON.stringify({ ...window.sessionStorage })).not.toContain(KEY)
  })

  it('Borrar quita la clave del campo y del estado', async () => {
    setup()
    render(<AgentView />)

    const input = (await screen.findByLabelText('Clave temporal de Gemini (opcional)')) as HTMLInputElement
    fireEvent.change(input, { target: { value: KEY } })
    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }))

    expect(input.value).toBe('')
    expect(screen.getByText('Sin clave temporal')).toBeTruthy()
  })

  it('el análisis se muestra como texto plano, sin HTML crudo, y envía la clave solo en el header', async () => {
    setup()
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          analysis: '<b>dato</b> con fuente',
          provider: 'gemini',
          model: 'gemini-3.8-flash',
          generatedAt: '2026-11-27T12:00:00Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
    render(<AgentView />)

    const input = await screen.findByLabelText('Clave temporal de Gemini (opcional)')
    fireEvent.change(input, { target: { value: KEY } })
    fireEvent.click(screen.getByRole('button', { name: 'Analizar empresa actual con IA' }))

    expect(await screen.findByText('<b>dato</b> con fuente')).toBeTruthy()
    const output = document.getElementById('ai-output') as HTMLElement
    expect(output.querySelector('b')).toBeNull()

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect((init.headers as Record<string, string>)['X-Pulso-Gemini-Key']).toBe(KEY)
  })

  it('muestra el estado del servidor cuando hay IA configurada', async () => {
    setup(true)
    render(<AgentView />)

    await waitFor(() => expect(screen.getByText('Groq · GPT-OSS conectado')).toBeTruthy())
    expect(screen.getByRole('button', { name: 'Analizar empresa actual con IA' }).hasAttribute('disabled')).toBe(false)
  })
})
