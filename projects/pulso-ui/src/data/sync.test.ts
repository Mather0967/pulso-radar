import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { Company, Workspace } from './types'

const { apiMock } = vi.hoisted(() => ({ apiMock: vi.fn() }))
vi.mock('@/lib/api', () => ({ api: apiMock }))

import { SyncEngine, CHANGE_DEBOUNCE_MS } from './sync'

const company: Company = { id: 'c-1', name: 'Panadería Sur', pipeline: 'Detectada', createdAt: '2026-11-01T10:00:00.000Z' }
const empty = { version: 1, evidence: [], cases: [], analyses: {}, reports: [], pilots: {} }
const ws = (companies: Company[]): Workspace => ({
  portfolio: { companies, demos: [], labs: [], tasks: [] },
  evidence: empty as Workspace['evidence'],
})

function err(status: number, data: unknown = { error: 'x' }) {
  return Object.assign(new Error('HTTP ' + status), { status, data })
}

const puts = () => apiMock.mock.calls.filter(([, init]) => init?.method === 'PUT')

beforeEach(() => {
  localStorage.clear()
  apiMock.mockReset()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('sincronización', () => {
  it('primer guardado sube los datos viejos del navegador cuando el servidor está vacío', async () => {
    localStorage.setItem('pulso-intelligence', JSON.stringify({ companies: [company], demos: [], labs: [], tasks: [] }))
    localStorage.setItem('pulso-evidence-v1', JSON.stringify(empty))
    apiMock.mockImplementation(async (_path: string, init?: { method?: string }) => {
      if (init?.method === 'PUT') return { data: { saved: true, revision: '"r1"', updatedAt: '2026-11-28T12:00:00.000Z' }, etag: null, status: 200 }
      return { data: { exists: false, revision: null, data: null, updatedAt: null }, etag: null, status: 200 }
    })

    const engine = new SyncEngine({ onState: () => {}, onWorkspace: () => {}, confirm: () => true })
    await engine.start()

    expect(puts()).toHaveLength(1)
    const body = puts()[0][1].body as { revision: string | null; data: Workspace }
    expect(body.revision).toBeNull()
    expect(body.data.portfolio.companies).toEqual([company])
  })

  it.each([409])('%i del servidor deja conflict con local y remoto, sin escribir en el servidor', async (status) => {
    vi.useFakeTimers()
    const local0 = ws([company])
    const local1 = ws([{ ...company, name: 'Panadería Sur SRL' }])
    const remote = ws([{ ...company, name: 'Otro dispositivo' }])
    let gets = 0
    apiMock.mockImplementation(async (_path: string, init?: { method?: string }) => {
      if (init?.method === 'PUT') throw err(status, { error: 'Otro dispositivo guardó cambios.', conflict: true })
      gets++
      const data = gets === 1 ? local0 : remote
      return { data: { exists: true, revision: '"r0"', data, updatedAt: null }, etag: null, status: 200 }
    })
    localStorage.setItem('pulso-intelligence', JSON.stringify(local0.portfolio))
    localStorage.setItem('pulso-evidence-v1', JSON.stringify(local0.evidence))

    const states: Array<{ status: string; local?: Workspace; remote?: Workspace }> = []
    const engine = new SyncEngine({ onState: (s) => states.push(s), onWorkspace: () => {}, confirm: () => true })
    await engine.start()
    engine.noteLocalChange(local1)
    await vi.advanceTimersByTimeAsync(CHANGE_DEBOUNCE_MS)

    const last = states.at(-1)!
    expect(last.status).toBe('conflict')
    expect(last.local).toEqual(local1)
    expect(last.remote).toEqual(remote)
    // nada se sobrescribe: el local queda como estaba y no hay segundo PUT
    expect(JSON.parse(localStorage.getItem('pulso-intelligence')!)).toEqual(local1.portfolio)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(puts()).toHaveLength(1)
  })

  it('resolveConflict("server") reemplaza lo local solo con confirmación', async () => {
    const local0 = ws([company])
    const remote = ws([{ ...company, name: 'Versión del servidor' }])
    apiMock.mockImplementation(async () => ({ data: { exists: true, revision: '"r9"', data: remote, updatedAt: null }, etag: null, status: 200 }))
    localStorage.setItem('pulso-intelligence', JSON.stringify(local0.portfolio))
    localStorage.setItem('pulso-evidence-v1', JSON.stringify(local0.evidence))

    const replaced: Workspace[] = []
    let answer = false
    const engine = new SyncEngine({ onState: () => {}, onWorkspace: (w) => replaced.push(w), confirm: () => answer })
    engine.noteLocalChange(local0) // local con cambios no subidos
    await engine.resolveConflict('server')
    expect(replaced).toHaveLength(0) // sin confirmación no pasa nada

    answer = true
    await engine.resolveConflict('server')
    expect(replaced).toHaveLength(1)
    expect(replaced[0]).toEqual(remote)
    expect(JSON.parse(localStorage.getItem('pulso-intelligence')!).companies[0].name).toBe('Versión del servidor')
  })
})
