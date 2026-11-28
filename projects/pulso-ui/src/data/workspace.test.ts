import { describe, it, expect } from 'vitest'
import { validateWorkspace } from '@pulso-core/cloud.mjs'
import { reduce, emptyWorkspace, calculateGap } from './workspace'
import { evidenceBackupText, fullBackupText, parseBackup } from './backup'
import type { Company, EvidenceRecord, Workspace } from './types'

const company: Company = {
  id: 'c-1',
  name: 'Panadería Sur',
  sector: 'Panadería / Gastronomía',
  city: 'Rivera',
  website: '',
  process: 'Pedidos por WhatsApp',
  pipeline: 'Detectada',
  nextContact: '',
  owner: '',
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
}

const record: EvidenceRecord = {
  id: 'e-1',
  title: 'Pedido recibido por WhatsApp',
  body: 'Cliente pide 3 facturas por WhatsApp cada mañana.',
  source: 'https://example.com/nota',
  date: '2026-11-20',
  type: 'hecho',
  companyId: 'c-1',
  sector: 'Panadería / Gastronomía',
  reviewed: false,
  conditions: '',
  format: 'nota',
  createdAt: '2026-11-20T12:00:00.000Z',
}

describe('reducer de empresas', () => {
  it('agrega, edita, etapa, responsable, contacto y archiva; el resultado pasa validateWorkspace', () => {
    let s: Workspace = emptyWorkspace()
    s = reduce(s, { type: 'company/add', company })
    s = reduce(s, { type: 'company/update', id: 'c-1', patch: { name: 'Panadería Sur SRL' } })
    s = reduce(s, { type: 'company/stage', id: 'c-1', stage: 'Reunión' })
    s = reduce(s, { type: 'company/owner', id: 'c-1', owner: 'Ana' })
    s = reduce(s, { type: 'company/nextContact', id: 'c-1', date: '2026-12-02' })
    s = reduce(s, { type: 'company/archive', id: 'c-1' })
    expect(s.portfolio.companies[0]).toMatchObject({
      name: 'Panadería Sur SRL',
      pipeline: 'Archivada',
      owner: 'Ana',
      nextContact: '2026-12-02',
    })
    expect(() => validateWorkspace(s)).not.toThrow()

    s = reduce(s, { type: 'company/restore', id: 'c-1' })
    expect(s.portfolio.companies[0].pipeline).toBe('Detectada')
  })

  it('no muta el estado anterior', () => {
    const before = reduce(emptyWorkspace(), { type: 'company/add', company })
    const snapshot = JSON.stringify(before)
    reduce(before, { type: 'company/archive', id: 'c-1' })
    expect(JSON.stringify(before)).toBe(snapshot)
  })

  it('borrar empresa quita también su evidencia, análisis y piloto (el estado sigue válido)', () => {
    let s = reduce(emptyWorkspace(), { type: 'company/add', company })
    s = reduce(s, { type: 'record/add', kind: 'evidence', record })
    s = reduce(s, { type: 'company/remove', id: 'c-1' })
    expect(s.portfolio.companies).toHaveLength(0)
    expect(s.evidence.evidence).toHaveLength(0)
    expect(() => validateWorkspace(s)).not.toThrow()
  })

  it('calcula la brecha con las mismas fórmulas de la app vieja', () => {
    const e = calculateGap({ hours: 10, cost: 20, leads: 4, ticket: 100, margin: 50 })
    expect(e.labor).toBe(200)
    expect(e.revenue).toBe(200)
    expect(e.low).toBeCloseTo(200 * 0.35 + 200 * 0.15)
    expect(e.high).toBeCloseTo(200 * 0.7 + 200 * 0.4)
  })
})

describe('evidencia y respaldo', () => {
  it('agrega y revisa evidencia; el estado sigue válido', () => {
    let s = reduce(emptyWorkspace(), { type: 'company/add', company })
    s = reduce(s, { type: 'record/add', kind: 'evidence', record })
    s = reduce(s, { type: 'record/review', kind: 'evidence', id: 'e-1', reviewed: true })
    expect(s.evidence.evidence[0].reviewed).toBe(true)
    expect(() => validateWorkspace(s)).not.toThrow()
  })

  it('export → import v1 ida y vuelta devuelve el mismo estado', () => {
    let s = reduce(emptyWorkspace(), { type: 'company/add', company })
    s = reduce(s, { type: 'record/add', kind: 'evidence', record })
    const parsed = parseBackup(evidenceBackupText(s))
    expect(parsed.kind).toBe('v1')
    if (parsed.kind !== 'v1') throw new Error('se esperaba v1')
    const restored = reduce(emptyWorkspace(), {
      type: 'workspace/importV1',
      evidence: parsed.evidence,
      companies: parsed.companies,
    })
    expect(restored).toEqual(s)
  })

  it('export → import del respaldo completo (format pulso-workspace v2) ida y vuelta', () => {
    let s = reduce(emptyWorkspace(), { type: 'company/add', company })
    s = reduce(s, { type: 'task/add', task: { id: 't-1', title: 'Llamar', due: '', status: 'pending', createdAt: '2026-11-28T09:00:00.000Z' } })
    const parsed = parseBackup(fullBackupText(s))
    expect(parsed.kind).toBe('v2')
    if (parsed.kind !== 'v2') throw new Error('se esperaba v2')
    expect(parsed.workspace).toEqual(s)
  })
})
