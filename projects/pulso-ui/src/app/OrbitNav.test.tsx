import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { OrbitNav } from './OrbitNav'

const { mockGo } = vi.hoisted(() => ({ mockGo: vi.fn() }))

vi.mock('@/app/routes', () => ({
  useRoute: () => ({ view: 'command', companyId: null, go: mockGo }),
}))

vi.mock('@/data/store', () => ({
  usePulso: () => ({ state: { portfolio: { companies: [{ id: 'a' }, { id: 'b' }] } } }),
}))

const DESTINATIONS = [
  'Inicio',
  'Empresas',
  'Oportunidades',
  'Radar local',
  'Investigación',
  'Escenarios',
  'Demo Lab',
  'Asistente IA',
  'Laboratorios',
]

function trigger() {
  return screen.getByRole('button', { name: 'Navegación de Pulso' })
}

function openOrbit() {
  fireEvent.click(trigger())
  return screen.getByRole('group', { name: 'Secciones' })
}

describe('OrbitNav', () => {
  beforeEach(() => {
    mockGo.mockReset()
  })

  it('abre la órbita con el botón y muestra los 9 destinos', () => {
    render(<OrbitNav />)
    expect(trigger().getAttribute('aria-expanded')).toBe('false')

    const group = openOrbit()
    expect(trigger().getAttribute('aria-expanded')).toBe('true')

    const buttons = within(group).getAllByRole('button')
    expect(buttons).toHaveLength(9)
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(DESTINATIONS)
  })

  it('elegir un destino llama go(view)', () => {
    render(<OrbitNav />)
    const group = openOrbit()
    fireEvent.click(within(group).getByRole('button', { name: 'Demo Lab' }))
    expect(mockGo).toHaveBeenCalledTimes(1)
    expect(mockGo).toHaveBeenCalledWith('demos')
    expect(screen.queryByRole('group', { name: 'Secciones' })).toBeNull()
  })

  it('Esc cierra la órbita', () => {
    render(<OrbitNav />)
    openOrbit()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('group', { name: 'Secciones' })).toBeNull()
    expect(trigger().getAttribute('aria-expanded')).toBe('false')
  })

  it('existe un botón «Empresas» también con la órbita cerrada', () => {
    render(<OrbitNav />)
    const empresas = screen.getByRole('button', { name: 'Empresas' })
    fireEvent.click(empresas)
    expect(mockGo).toHaveBeenCalledWith('companies')
  })

  it('el ítem Empresas muestra el contador de empresas en la órbita', () => {
    render(<OrbitNav />)
    const group = openOrbit()
    const empresas = within(group).getByRole('button', { name: 'Empresas' })
    expect(empresas.querySelector('#company-count')?.textContent).toBe('2')
  })
})
