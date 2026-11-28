import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import type { Workspace } from '@/data/types'
import { emptyWorkspace } from '@/data/workspace'

const mocks = vi.hoisted(() => ({
  api: vi.fn(),
  dispatch: vi.fn(),
  state: null as unknown as Workspace,
}))

vi.mock('@/lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/api')>()
  return { ...actual, api: mocks.api }
})
vi.mock('@/data/store', () => ({ usePulso: () => ({ state: mocks.state, dispatch: mocks.dispatch }) }))
vi.mock('sonner', () => ({ toast: vi.fn() }))

import { ApiError } from '@/lib/api'
import RadarView from './index'

const capture = {
  source: 'OpenStreetMap',
  region: 'frontera',
  fetchedAt: '2026-11-27T12:00:00Z',
  cached: true,
  elements: [
    { type: 'node', id: 1, lat: -30.9, lon: -55.5, tags: { name: 'Panadería Norte', shop: 'bakery', 'addr:city': 'Rivera' } },
    {
      type: 'way',
      id: 2,
      center: { lat: -30.9, lon: -55.5 },
      tags: { name: 'Taller Sur', shop: 'car_repair', website: 'https://taller.example' },
    },
  ],
}

/** Responde el estado del agente con una captura y deja que cada test decida qué pasa al actualizar. */
function mockApi(onFresh: () => unknown) {
  mocks.api.mockImplementation(async (path: string) => {
    if (path === '/api/agent/state') {
      return { data: { available: true, businesses: capture, runs: [] }, etag: null, status: 200 }
    }
    if (path.startsWith('/api/businesses')) {
      return onFresh()
    }
    throw new Error(`ruta inesperada: ${path}`)
  })
}

describe('RadarView', () => {
  beforeEach(() => {
    mocks.dispatch.mockReset()
    mocks.api.mockReset()
    mocks.state = emptyWorkspace()
    window.history.replaceState(null, '', '#/radar')
  })

  afterEach(() => {
    cleanup()
  })

  it('importar seleccionadas despacha company/import con las empresas elegidas', async () => {
    mockApi(() => ({ data: capture, etag: null, status: 200 }))
    render(<RadarView />)

    await screen.findByText('Panadería Norte')
    fireEvent.click(screen.getByRole('checkbox', { name: /Panadería Norte/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Agregar seleccionadas' }))

    expect(mocks.dispatch).toHaveBeenCalledTimes(1)
    expect(mocks.dispatch).toHaveBeenCalledWith({
      type: 'company/import',
      companies: [
        expect.objectContaining({
          name: 'Panadería Norte',
          sector: 'bakery',
          city: 'Rivera',
          sourceId: 'osm:node/1',
          sourceUrl: 'https://www.openstreetmap.org/node/1',
        }),
      ],
    })
  })

  it('no despacha nada si ya están en la cartera', async () => {
    mocks.state = {
      ...mocks.state,
      portfolio: {
        ...mocks.state.portfolio,
        companies: [{ id: 'x', name: 'Panadería Norte', sourceId: 'osm:node/1' }],
      },
    }
    mockApi(() => ({ data: capture, etag: null, status: 200 }))
    render(<RadarView />)

    await screen.findByText('Panadería Norte')
    fireEvent.click(screen.getByRole('checkbox', { name: /Panadería Norte/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Agregar seleccionadas' }))

    expect(mocks.dispatch).not.toHaveBeenCalled()
  })

  it('actualizar con error 502 muestra el mensaje y conserva la lista visible', async () => {
    mockApi(() => {
      throw new ApiError('Fuente no disponible', 502, { error: 'Fuente no disponible' })
    })
    render(<RadarView />)

    await screen.findByText('Panadería Norte')
    fireEvent.click(screen.getByRole('button', { name: 'Actualizar fuente' }))

    await waitFor(() => expect(screen.getByText(/No se pudo actualizar: Fuente no disponible/)).toBeTruthy())
    expect(screen.getByText('Panadería Norte')).toBeTruthy()
    expect(screen.getByText(/Se conservan los datos ya visibles/)).toBeTruthy()
  })
})
