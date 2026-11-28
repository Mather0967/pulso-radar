import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import type { Company, Workspace } from '@/data/types'
import type { Action } from '@/data/store'
import { emptyWorkspace } from '@/data/workspace'

// Store en memoria con el reducer real: el alta cambia el estado y la vista se vuelve a renderizar.
const bus = vi.hoisted(() => ({ state: null as unknown as Workspace, listeners: new Set<() => void>() }))
vi.mock('@/data/store', async () => {
  const React = await import('react')
  const { reduce } = await import('@/data/workspace')
  const subscribe = (listener: () => void) => {
    bus.listeners.add(listener)
    return () => {
      bus.listeners.delete(listener)
    }
  }
  return {
    usePulso: () => {
      const state = React.useSyncExternalStore(subscribe, () => bus.state)
      const dispatch = (action: Action) => {
        bus.state = reduce(bus.state, action)
        bus.listeners.forEach((listener) => listener())
      }
      return { state, dispatch }
    },
  }
})

// El expediente lo construye otro trabajador: acá basta con el nodo que usan los QA.
vi.mock('@/features/workspace/Dossier', async () => {
  const React = await import('react')
  return {
    Dossier: ({ companyId }: { companyId: string }) => React.createElement('div', { id: 'workspace-view', 'data-company': companyId }),
  }
})

import CompaniesView from './index'
import { StageBadge } from './StageBadge'
import { filterCompanies } from './model'

const sol: Company = { id: 'sol', name: 'Panadería Sol', sector: 'Comercio', city: 'Rivera', process: 'Pedidos por WhatsApp' }
const norte: Company = {
  id: 'norte',
  name: 'Taller Norte',
  sector: 'Servicios',
  city: 'Livramento',
  footprint: { instagram: '', facebook: '', linkedin: '', maps: '', notes: 'Visto en la calle' },
}
const vieja: Company = { id: 'vieja', name: 'Librería Vieja', sector: 'Comercio', city: 'Rivera', pipeline: 'Archivada' }

function workspaceWith(companies: Company[]): Workspace {
  const base = emptyWorkspace()
  return { ...base, portfolio: { ...base.portfolio, companies } }
}

function setRIVECT(value: unknown) {
  ;(window as unknown as { RIVECT?: unknown }).RIVECT = value
}

beforeEach(() => {
  window.location.hash = ''
  setRIVECT(undefined)
  bus.state = workspaceWith([sol, norte, vieja])
})

afterEach(() => {
  cleanup()
  setRIVECT(undefined)
  window.location.hash = ''
})

function cardNames(): string[] {
  return Array.from(document.querySelectorAll('[data-company-id] .text-headline')).map((el) => el.textContent ?? '')
}

describe('alta de empresa', () => {
  it('crea la empresa y abre su expediente', () => {
    render(<CompaniesView />)

    fireEvent.click(screen.getByRole('button', { name: 'Agregar empresa' }))
    fireEvent.change(document.getElementById('company-name') as HTMLElement, { target: { value: '  Carnicería Este  ' } })
    fireEvent.change(document.getElementById('company-sector') as HTMLElement, { target: { value: 'Comercio' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar empresa' }))

    const created = bus.state.portfolio.companies.find((company) => company.name === 'Carnicería Este')
    expect(created).toBeTruthy()
    expect(created?.city).toBe('Rivera')
    expect(cardNames()).toContain('Carnicería Este')

    const workspace = document.getElementById('workspace-view')
    expect(workspace).toBeTruthy()
    expect(workspace?.getAttribute('data-company')).toBe(created?.id)
  })

  it('el shell pide add-company y abre el formulario; en solo lectura no hay alta', () => {
    const { unmount } = render(<CompaniesView />)
    act(() => {
      window.dispatchEvent(new CustomEvent('pulso:shell-action', { detail: { action: 'add-company', view: 'companies' } }))
    })
    expect(document.getElementById('company-form')).toBeTruthy()
    unmount()
    cleanup()

    setRIVECT({ access: 'viewer' })
    render(<CompaniesView />)
    expect(screen.queryByRole('button', { name: 'Agregar empresa' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Archivar Panadería Sol' })).toBeNull()
  })
})

describe('búsqueda y archivadas', () => {
  it('la búsqueda filtra por nombre, sector o ciudad sin distinguir mayúsculas', () => {
    render(<CompaniesView />)
    expect(cardNames()).toEqual(['Panadería Sol', 'Taller Norte'])

    fireEvent.change(document.getElementById('company-search') as HTMLElement, { target: { value: 'LIVRAMENTO' } })
    expect(cardNames()).toEqual(['Taller Norte'])

    fireEvent.change(document.getElementById('company-search') as HTMLElement, { target: { value: 'nada de esto' } })
    expect(screen.getByText('No hay empresas con estos filtros.')).toBeTruthy()
  })

  it('«Ver archivadas» muestra solo las archivadas y permite restaurar', () => {
    render(<CompaniesView />)
    fireEvent.click(screen.getByRole('switch', { name: 'Ver archivadas' }))
    expect(cardNames()).toEqual(['Librería Vieja'])

    fireEvent.click(screen.getByRole('button', { name: 'Restaurar Librería Vieja' }))
    expect(bus.state.portfolio.companies.find((c) => c.id === 'vieja')?.pipeline).toBe('Detectada')
    expect(screen.getByText('No hay empresas con estos filtros.')).toBeTruthy()
  })

  it('archivar saca la tarjeta de la lista activa', () => {
    render(<CompaniesView />)
    fireEvent.click(screen.getByRole('button', { name: 'Archivar Taller Norte' }))
    expect(cardNames()).toEqual(['Panadería Sol'])
  })
})

describe('filtro por etapa', () => {
  it('filterCompanies usa la etapa derivada y separa archivadas', () => {
    const demo: Company = { ...sol, id: 'demo', name: 'Demo Sol', demoId: 'd1' }
    const list = [sol, norte, demo, vieja]
    const names = (stage: Parameters<typeof filterCompanies>[1]['stage'], showArchived = false) =>
      filterCompanies(list, { query: '', stage, showArchived }).map((c) => c.name)

    expect(names('all')).toEqual(['Panadería Sol', 'Taller Norte', 'Demo Sol'])
    expect(names('Investigando')).toEqual(['Taller Norte'])
    expect(names('Demo lista')).toEqual(['Demo Sol'])
    expect(names('all', true)).toEqual(['Librería Vieja'])
  })
})

describe('StageBadge', () => {
  it('muestra la etapa y la marca para estilos', () => {
    render(<StageBadge stage="Demo lista" />)
    const badge = screen.getByText('Demo lista')
    expect(badge).toBeTruthy()
    expect(badge.closest('[data-stage]')?.getAttribute('data-stage')).toBe('Demo lista')
  })

  it('una etapa temprana se renderiza sin brillo especial', () => {
    const { container } = render(<StageBadge stage="Detectada" />)
    expect(within(container).getByText('Detectada')).toBeTruthy()
  })
})
