import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import type { Company, Workspace } from '@/data/types'
import { emptyWorkspace } from '@/data/workspace'

const store = vi.hoisted(() => ({ state: null as unknown as Workspace, dispatch: null as unknown as (a: unknown) => void }))
vi.mock('@/data/store', () => ({ usePulso: () => ({ state: store.state, dispatch: store.dispatch }) }))

import { ResearchPanel } from './ResearchPanel'
import { footprintSummary } from './footprint'

// Un trabajo en curso nunca responde: la prueba solo mira el estado de los controles.
const apiMock = vi.hoisted(() => ({ fn: null as unknown as (path: string, init?: { method?: string }) => Promise<unknown> }))
vi.mock('@/lib/api', () => ({
  api: (path: string, init?: { method?: string }) => apiMock.fn(path, init),
  ApiError: class ApiError extends Error {
    status = 0
  },
}))

function workspaceWith(companies: Company[]): Workspace {
  const base = emptyWorkspace()
  return { ...base, portfolio: { ...base.portfolio, companies } }
}

function setRIVECT(value: unknown) {
  ;(window as unknown as { RIVECT?: unknown }).RIVECT = value
}

const company: Company = {
  id: 'a',
  name: 'Panadería Sol',
  website: 'https://sol.example',
  footprint: { instagram: '@sol', facebook: '', linkedin: '', maps: '', notes: 'Visto en la calle' },
}

beforeEach(() => {
  store.dispatch = vi.fn()
  apiMock.fn = () => new Promise(() => {})
  setRIVECT(undefined)
})

afterEach(() => {
  cleanup()
  setRIVECT(undefined)
})

describe('Investigación: huella digital', () => {
  it('el puntaje sale de los datos dados: sitio (18) + 3 datos × 13 + notas (8) = 65', () => {
    store.state = workspaceWith([company])
    render(<ResearchPanel companyId="a" />)

    expect(document.getElementById('footprint-score')?.textContent).toBe('65')
    expect(document.getElementById('footprint-title')?.textContent).toBe('Panadería Sol')
  })

  it('sin datos de huella el puntaje es cero y se pide cargar enlaces', () => {
    store.state = workspaceWith([{ id: 'b', name: 'Taller Norte' }])
    render(<ResearchPanel companyId="b" />)

    expect(document.getElementById('footprint-score')?.textContent).toBe('0')
    expect(screen.getByText('Agregá enlaces y observaciones públicas para construir la primera huella.')).toBeTruthy()
  })

  it('el resumen de canales y vacíos sigue la regla de la vista vieja', () => {
    const summary = footprintSummary(company)
    expect(summary.channels.map((c) => c.label)).toEqual(['Sitio', 'Instagram'])
    expect(summary.gaps).toEqual(['ficha de ubicación/reseñas'])
  })

  it('un enlace que no es http(s) no se muestra como enlace', () => {
    store.state = workspaceWith([{ ...company, footprint: { ...company.footprint!, maps: 'javascript:alert(1)' } }])
    render(<ResearchPanel companyId="a" />)

    const links = Array.from(document.querySelectorAll('a')).map((a) => a.getAttribute('href') ?? '')
    expect(links.some((href) => href.startsWith('javascript:'))).toBe(false)
  })
})

describe('Investigación: trabajo con IA', () => {
  it('un trabajo activo por empresa deshabilita Investigar', () => {
    store.state = workspaceWith([{ ...company, aiJob: 'job-1' }])
    render(<ResearchPanel companyId="a" />)

    const run = document.getElementById('research-run') as HTMLButtonElement
    expect(run.textContent).toBe('Investigación en curso…')
    expect(run.disabled).toBe(true)
  })

  it('en modo solo lectura no se puede investigar ni guardar huella', () => {
    setRIVECT({ access: 'viewer' })
    store.state = workspaceWith([company])
    render(<ResearchPanel companyId="a" />)

    expect((document.getElementById('research-run') as HTMLButtonElement).disabled).toBe(true)
    expect((document.getElementById('research-web') as HTMLInputElement).disabled).toBe(true)
  })

  it('las referencias del informe abren con rel seguro y solo con URL http(s)', () => {
    const report = {
      summary: 'Resumen',
      identity: { status: 'likely', reason: 'Coincide con la ficha.', sourceIds: ['s1'] },
      search: { requested: true, confirmed: true },
      facts: [{ text: 'Abre de lunes a sábado.', sourceIds: ['s1'] }],
      channels: [{ platform: 'Web', url: 'https://sol.example', reason: 'Sitio propio', sourceIds: ['s1'] }],
      sources: [
        { id: 's1', url: 'https://sol.example/inicio', title: 'Inicio', publisher: 'Sol', excerpt: '', date: null, trace: 'tool_result' },
        { id: 's2', url: 'javascript:alert(1)', title: 'Mala', publisher: '', excerpt: '', date: null, trace: 'provider_reference' },
      ],
    }
    store.state = workspaceWith([{ ...company, aiReport: report as unknown as Company['aiReport'] }])
    render(<ResearchPanel companyId="a" />)

    const external = Array.from(document.querySelectorAll('a[target="_blank"]'))
    expect(external.length).toBeGreaterThan(0)
    for (const link of external) expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull()
    expect(screen.getByText('Informe con fuentes')).toBeTruthy()
  })
})

describe('Investigación: cancelar', () => {
  it('Cancelar llama al servidor y recién después limpia el trabajo', async () => {
    const calls: string[] = []
    apiMock.fn = (path, init) => {
      if (init?.method === 'POST') {
        calls.push(path)
        return Promise.resolve({ data: { id: 'job-1', status: 'cancelled' }, etag: null, status: 200 })
      }
      return new Promise(() => {})
    }
    store.state = workspaceWith([{ ...company, aiJob: 'job-1' }])
    render(<ResearchPanel companyId="a" />)

    fireEvent.click(screen.getByText('Cancelar investigación'))

    await waitFor(() => expect(store.dispatch).toHaveBeenCalledWith({ type: 'company/job', id: 'a', jobId: null }))
    expect(calls).toEqual(['/api/ai/research/job-1/cancel'])
    expect(screen.getByRole('status').textContent).toContain('Investigación cancelada')
  })
})

describe('Investigación: sin IA configurada', () => {
  it('deshabilita investigar y muestra un solo mensaje claro', async () => {
    apiMock.fn = (path) =>
      path === '/api/ai/status'
        ? Promise.resolve({ data: { configured: false, provider: null, webResearchReady: false }, etag: null, status: 200 })
        : new Promise(() => {})
    store.state = workspaceWith([company])
    render(<ResearchPanel companyId="a" />)

    await waitFor(() => expect((document.getElementById('research-run') as HTMLButtonElement).disabled).toBe(true))
    const text = screen.getByRole('status').textContent ?? ''
    expect(text).toContain('Pedile al administrador')
    expect(text).not.toMatch(/NVIDIA|Tavily/)
  })
})
