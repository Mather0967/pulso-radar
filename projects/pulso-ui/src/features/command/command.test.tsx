import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import type { Company, Economics, Demo, Workspace } from '@/data/types'
import { emptyWorkspace } from '@/data/workspace'

// Estado controlado: el store real arranca sincronización y localStorage.
const store = vi.hoisted(() => ({ state: null as unknown as Workspace }))
vi.mock('@/data/store', () => ({ usePulso: () => ({ state: store.state }) }))

// Las cifras entran contando al ver la fila. En jsdom no hay IntersectionObserver real:
// forzamos "en vista" para que el valor final quede visible de inmediato.
vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>()
  return { ...actual, useInView: () => true }
})

import CommandView from './index'

function economics(mid: number): Economics {
  return { hours: 10, cost: 20, leads: 5, ticket: 100, margin: 50, labor: 200, revenue: 250, low: mid - 100, mid, high: mid + 100 }
}

// Dos empresas de ejemplo:
// A: web + instagram = 2 evidencias (lista para diagnóstico), oportunidad 1200, con demo.
// B: solo notas = 1 evidencia (no lista), oportunidad 800.
const companyA: Company = {
  id: 'a',
  name: 'Panadería Sol',
  website: 'https://sol.example',
  footprint: { instagram: '@sol', facebook: '', linkedin: '', maps: '', notes: '' },
  economics: economics(1200),
  demoId: 'demo-1',
}
const companyB: Company = {
  id: 'b',
  name: 'Taller Norte',
  footprint: { instagram: '', facebook: '', linkedin: '', maps: '', notes: 'Visto en la calle' },
  economics: economics(800),
}
const demo: Demo = { id: 'demo-1', companyId: 'a', title: 'Pedidos', type: 'orders', goal: '', html: '', createdAt: '2026-11-01T00:00:00Z' }

function workspaceWith(companies: Company[], demos: Demo[] = []): Workspace {
  const base = emptyWorkspace()
  return { ...base, portfolio: { ...base.portfolio, companies, demos } }
}

function setRIVECT(value: unknown) {
  ;(window as unknown as { RIVECT?: unknown }).RIVECT = value
}

beforeEach(() => {
  window.location.hash = ''
  setRIVECT(undefined)
})

afterEach(() => {
  cleanup()
  setRIVECT(undefined)
  window.location.hash = ''
})

describe('Inicio (command)', () => {
  it('muestra las cifras de la cartera con dos empresas de ejemplo', () => {
    store.state = workspaceWith([companyA, companyB], [demo])
    render(<CommandView />)

    // Total = 1200 + 800. Los números usan el mismo formato que el componente (locale del navegador).
    expect(document.getElementById('total-opportunity')?.textContent).toBe(`USD ${(2000).toLocaleString()}`)
    expect(document.getElementById('metric-companies')?.textContent).toBe('2')
    expect(document.getElementById('metric-ready')?.textContent).toBe('1')
    expect(document.getElementById('metric-demos')?.textContent).toBe('1')
  })

  it('la cola prioriza por oportunidad y evidencia, y muestra el texto de la vista vieja', () => {
    store.state = workspaceWith([companyA, companyB], [demo])
    render(<CommandView />)

    const rows = document.getElementById('priority-list')!.querySelectorAll('button')
    expect(rows).toHaveLength(2)
    expect(rows[0].textContent).toContain('Panadería Sol')
    expect(rows[0].textContent).toContain('Validar supuestos en conversación · 2 evidencias')
    expect(rows[1].textContent).toContain('Taller Norte')
    expect(rows[1].textContent).toContain('Generar una demo · 1 evidencias')
  })

  it('muestra la nota de rango orientativo', () => {
    store.state = workspaceWith([companyA, companyB], [demo])
    render(<CommandView />)
    expect(screen.getByText('Rango orientativo de la cartera. No es ahorro confirmado.')).toBeTruthy()
  })

  it('clic en una prioridad abre el expediente de la empresa', () => {
    store.state = workspaceWith([companyA, companyB], [demo])
    render(<CommandView />)

    const row = within(document.getElementById('priority-list')!).getByRole('button', { name: /Panadería Sol/ })
    fireEvent.click(row)
    expect(window.location.hash).toBe('#/workspace/a')
  })

  it('clic en un punto del mapa abre el expediente de la empresa', () => {
    store.state = workspaceWith([companyA, companyB], [demo])
    render(<CommandView />)

    const bar = screen.getByRole('button', { name: /Taller Norte, madurez digital/ })
    fireEvent.click(bar)
    expect(window.location.hash).toBe('#/workspace/b')
  })

  it('sin empresas muestra el estado vacío con el CTA que dispara add-company', () => {
    store.state = workspaceWith([])
    render(<CommandView />)

    expect(document.getElementById('total-opportunity')?.textContent).toBe('USD 0')
    expect(screen.getByText('Agregá la primera empresa para crear una cola de investigación.')).toBeTruthy()
    expect(screen.getByText('El mapa aparecerá con la cartera.')).toBeTruthy()

    const listener = vi.fn()
    window.addEventListener('pulso:shell-action', listener)
    fireEvent.click(screen.getByRole('button', { name: 'Agregar empresa' }))
    window.removeEventListener('pulso:shell-action', listener)

    expect(listener).toHaveBeenCalledTimes(1)
    const event = listener.mock.calls[0][0] as CustomEvent<{ action: string; view: string }>
    expect(event.detail).toEqual({ action: 'add-company', view: 'command' })
  })

  it('en modo solo lectura no ofrece el CTA de alta', () => {
    setRIVECT({ access: 'viewer' })
    store.state = workspaceWith([])
    render(<CommandView />)

    expect(screen.queryByRole('button', { name: 'Agregar empresa' })).toBeNull()
  })
})
