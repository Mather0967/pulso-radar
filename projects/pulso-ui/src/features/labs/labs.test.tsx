import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import type { Lab, Workspace } from '@/data/types'
import { emptyWorkspace } from '@/data/workspace'


// Store real en memoria: el reducer de datos decide el estado, sin localStorage ni sincronización.
const store = vi.hoisted(() => ({ initial: null as unknown as Workspace }))
vi.mock('@/data/store', async () => {
  const React = await import('react')
  const { reduce } = await import('@/data/workspace')
  return {
    usePulso: () => {
      const [state, setState] = React.useState(() => store.initial)
      return { state, dispatch: (action: Parameters<typeof reduce>[1]) => setState((s) => reduce(s, action)) }
    },
  }
})

vi.mock('@/app/routes', () => ({ useRoute: () => ({ view: 'labs', companyId: null, go: () => {} }) }))

import LabsView from './index'

function workspaceWith(labs: Lab[]): Workspace {
  const base = emptyWorkspace()
  return { ...base, portfolio: { ...base.portfolio, labs } }
}

function labFixture(overrides: Partial<Lab> = {}): Lab {
  return {
    id: 'lab-1',
    companyId: '',
    title: 'Agenda base',
    goal: '',
    type: 'booking',
    sample: false,
    rows: [],
    createdAt: '2026-11-01T00:00:00Z',
    ...overrides,
  }
}

/** Lee el BOOT que `labDocument` incrusta en el srcdoc: lab y token del iframe. */
function bootOf(frame: HTMLIFrameElement): { lab: Lab; token: string } {
  const match = /const BOOT=(\{.*?\});\(function/s.exec(frame.getAttribute('srcdoc') ?? '')
  if (!match) throw new Error('El srcdoc del laboratorio no trae BOOT')
  return JSON.parse(match[1])
}

/** Simula un postMessage que llega desde el iframe (el origen del evento es su contentWindow). */
function postFromFrame(frame: HTMLIFrameElement, data: unknown) {
  const event = new MessageEvent('message', { data })
  Object.defineProperty(event, 'source', { value: frame.contentWindow })
  window.dispatchEvent(event)
}

beforeEach(() => {
  store.initial = workspaceWith([])
  ;(window as unknown as { RIVECT?: unknown }).RIVECT = undefined
})

afterEach(() => {
  cleanup()
  document.head.querySelectorAll('meta[name=pulso-nonce]').forEach((m) => m.remove())
})

describe('LabsView', () => {
  it('el srcdoc usa el nonce de la página y nunca el CSRF', () => {
    ;(window as unknown as { RIVECT?: unknown }).RIVECT = { id: 'u', csrf: 'CSRF-SECRETO', access: 'editor' }
    const meta = document.createElement('meta')
    meta.name = 'pulso-nonce'
    meta.content = 'bm9uY2U9'
    document.head.appendChild(meta)
    store.initial = workspaceWith([labFixture()])
    render(<LabsView />)
    const srcdoc = (document.getElementById('lab-frame') as HTMLIFrameElement).getAttribute('srcdoc') ?? ''
    expect(srcdoc).toContain('<script nonce="bm9uY2U9">')
    expect(srcdoc).not.toContain('CSRF-SECRETO')
  })

  it('crear un laboratorio agrega uno del tipo elegido', () => {
    render(<LabsView />)

    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Pedidos del local' } })
    fireEvent.change(screen.getByLabelText('Flujo'), { target: { value: 'orders' } })
    fireEvent.click(screen.getByRole('button', { name: 'Crear laboratorio' }))

    expect(screen.getByText('Pedidos y ventas · 0 registros')).toBeTruthy()
    const frame = document.getElementById('lab-frame') as HTMLIFrameElement
    expect(frame).toBeTruthy()
    expect(bootOf(frame).lab).toMatchObject({ title: 'Pedidos del local', type: 'orders', rows: [] })
  })

  it('postMessage del iframe con filas actualiza el estado', () => {
    store.initial = workspaceWith([labFixture()])
    render(<LabsView />)

    const frame = document.getElementById('lab-frame') as HTMLIFrameElement
    const { lab, token } = bootOf(frame)
    const row = { id: 'r1', title: 'Reserva de prueba', contact: 'Ana', date: '2026-12-01T10:00', status: 'Pendiente' }

    act(() => postFromFrame(frame, { type: 'pulso:lab', id: lab.id, token, rows: [row] }))

    expect(screen.getByText('Agenda y reservas · 1 registros')).toBeTruthy()
  })

  it('ignora mensajes con token ajeno o con filas inválidas', () => {
    store.initial = workspaceWith([labFixture()])
    render(<LabsView />)

    const frame = document.getElementById('lab-frame') as HTMLIFrameElement
    const { lab } = bootOf(frame)

    act(() =>
      postFromFrame(frame, {
        type: 'pulso:lab',
        id: lab.id,
        token: 'token-ajeno',
        rows: [{ id: 'r1', title: 'Intruso' }],
      }),
    )
    expect(screen.getByText('Agenda y reservas · 0 registros')).toBeTruthy()
  })
})
