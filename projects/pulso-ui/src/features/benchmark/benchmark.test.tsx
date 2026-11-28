import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import type { Company, Workspace } from '@/data/types'
import { calculateGap, emptyWorkspace } from '@/data/workspace'

const store = vi.hoisted(() => ({ state: null as unknown as Workspace, dispatch: null as unknown as (a: unknown) => void }))
vi.mock('@/data/store', () => ({ usePulso: () => ({ state: store.state, dispatch: store.dispatch }) }))

import { BenchmarkPanel } from './BenchmarkPanel'
import { csvCell, scenarioCSV } from './csv'
import { financeOf } from './finance'

function workspaceWith(companies: Company[]): Workspace {
  const base = emptyWorkspace()
  return { ...base, portfolio: { ...base.portfolio, companies } }
}

beforeEach(() => {
  store.dispatch = vi.fn()
})

afterEach(() => {
  cleanup()
})

describe('Benchmark: brecha con inputs dados', () => {
  it('calcular la brecha despacha los inputs del formulario', () => {
    store.state = workspaceWith([{ id: 'a', name: 'Panadería Sol', sector: 'panadería' }])
    render(<BenchmarkPanel companyId="a" />)

    fireEvent.change(document.getElementById('manual-hours') as HTMLInputElement, { target: { value: '10' } })
    fireEvent.change(document.getElementById('hour-cost') as HTMLInputElement, { target: { value: '20' } })
    fireEvent.change(document.getElementById('missed-leads') as HTMLInputElement, { target: { value: '5' } })
    fireEvent.change(document.getElementById('average-ticket') as HTMLInputElement, { target: { value: '100' } })
    fireEvent.change(document.getElementById('gross-margin') as HTMLInputElement, { target: { value: '50' } })
    fireEvent.click(screen.getByRole('button', { name: 'Calcular brecha' }))

    expect(store.dispatch).toHaveBeenCalledWith({
      type: 'company/economics',
      id: 'a',
      inputs: { hours: 10, cost: 20, leads: 5, ticket: 100, margin: 50 },
    })
  })

  it('el resultado muestra costo de horas y margen con los inputs (10 h × USD 20 = 200; 5 × 100 × 50 % = 250)', () => {
    const economics = calculateGap({ hours: 10, cost: 20, leads: 5, ticket: 100, margin: 50 })
    store.state = workspaceWith([{ id: 'a', name: 'Panadería Sol', economics }])
    render(<BenchmarkPanel companyId="a" />)

    const result = document.getElementById('gap-result')?.textContent ?? ''
    expect(economics.labor).toBe(200)
    expect(economics.revenue).toBe(250)
    expect(result).toContain('USD 200')
    expect(result).toContain('USD 250')
    expect(result).toContain('10 horas × USD 20 por hora')
    expect(document.getElementById('gap-title')?.textContent).toBe('Panadería Sol')
  })

  it('sin brecha calculada muestra el aviso de supuestos', () => {
    store.state = workspaceWith([{ id: 'a', name: 'Taller Norte' }])
    render(<BenchmarkPanel companyId="a" />)

    expect(screen.getByText(/Ingresá tus supuestos para calcular costos declarados/)).toBeTruthy()
  })
})

describe('Benchmark: exportación CSV', () => {
  it('neutraliza una celda que empieza con = (como labCSV)', () => {
    expect(csvCell('=SUM(1)')).toBe(`"'=SUM(1)"`)
    expect(csvCell('+1+1')).toBe(`"'+1+1"`)
    expect(csvCell('@cmd')).toBe(`"'@cmd"`)
  })

  it('conserva los negativos y los datos pendientes', () => {
    expect(csvCell(-12.5)).toBe('"-12.5"')
    expect(csvCell(null)).toBe('""')
  })

  it('el CSV de escenarios neutraliza el nombre de la empresa', () => {
    const economics = calculateGap({ hours: 10, cost: 20, leads: 5, ticket: 100, margin: 50 })
    const company: Company = { id: 'a', name: '=SUM(1)', economics }
    const csv = scenarioCSV(financeOf(company), '=SUM(1)')

    const rows = csv.replace('﻿', '').split('\r\n')
    expect(rows[0].startsWith('"empresa"')).toBe(true)
    expect(rows.slice(1).every((row) => row.startsWith(`"'=SUM(1)"`))).toBe(true)
    expect(rows).toHaveLength(4)
  })
})
