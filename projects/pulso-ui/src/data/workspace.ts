import { SECTORS, validateRecord } from '@pulso-core/evidence.mjs'
import { LAB_TYPES } from '@pulso-core/lab.mjs'
import type {
  Analysis,
  AIScenario,
  Company,
  Demo,
  EconomicsInputs,
  EvidenceData,
  EvidenceRecord,
  Footprint,
  Lab,
  LabRow,
  Pilot,
  RecordKind,
  Report,
  ResearchReport,
  Stage,
  Task,
  Workspace,
} from './types'

export { SECTORS, LAB_TYPES }

export const STAGES: Stage[] = ['Detectada', 'Investigando', 'Reunión', 'Propuesta', 'Piloto', 'Cliente', 'Archivada']

/** Límites de validateWorkspace / validateBackup (src/cloud.mjs, src/evidence.mjs, src/lab.mjs). */
export const LIMITS = {
  companies: 1000,
  demos: 200,
  labs: 100,
  labRows: 500,
  tasks: 2000,
  records: 2000, // evidence + cases
  reports: 500,
  bytes: 3_000_000,
}

export type Action =
  | { type: 'company/add'; company: Company }
  | { type: 'company/update'; id: string; patch: Partial<Company> }
  | { type: 'company/archive'; id: string }
  | { type: 'company/restore'; id: string }
  | { type: 'company/stage'; id: string; stage: Stage }
  | { type: 'company/owner'; id: string; owner: string }
  | { type: 'company/nextContact'; id: string; date: string }
  | { type: 'company/remove'; id: string }
  | { type: 'company/footprint'; id: string; website: string; footprint: Footprint }
  | { type: 'company/economics'; id: string; inputs: EconomicsInputs }
  | { type: 'company/scenario'; id: string; scenario: AIScenario }
  | { type: 'company/job'; id: string; jobId: string | null }
  | { type: 'company/report'; id: string; report: ResearchReport }
  | { type: 'company/import'; companies: Company[] } // radar OSM, omite sourceId repetido
  | { type: 'demo/add'; demo: Demo }
  | { type: 'task/add'; task: Task }
  | { type: 'task/toggle'; id: string }
  | { type: 'task/remove'; id: string }
  | { type: 'record/add'; kind: RecordKind; record: EvidenceRecord }
  | { type: 'record/update'; kind: RecordKind; id: string; patch: Partial<EvidenceRecord> }
  | { type: 'record/review'; kind: RecordKind; id: string; reviewed: boolean }
  | { type: 'record/remove'; kind: RecordKind; id: string }
  | { type: 'report/emit'; report: Report }
  | { type: 'analysis/save'; companyId: string; analysis: Analysis }
  | { type: 'pilot/save'; companyId: string; pilot: Pilot }
  | { type: 'lab/add'; lab: Lab }
  | { type: 'lab/remove'; id: string }
  | { type: 'lab/rows'; labId: string; rows: LabRow[]; at?: string } // reemplazo (iframe, importar JSON); `at` = fecha ISO de actualización
  | { type: 'lab/row/add'; labId: string; row: LabRow }
  | { type: 'lab/row/update'; labId: string; rowId: string; patch: Partial<LabRow> } // estado y stock
  | { type: 'lab/row/remove'; labId: string; rowId: string }
  | { type: 'workspace/replace'; workspace: Workspace } // carga del servidor o respaldo completo
  | { type: 'workspace/importV1'; evidence: EvidenceData; companies: Company[] } // respaldo v1

export function emptyWorkspace(): Workspace {
  return {
    portfolio: { companies: [], demos: [], labs: [], tasks: [] },
    evidence: { version: 1, evidence: [], cases: [], analyses: {}, reports: [], pilots: {} },
  }
}

/** Completa las listas que la app vieja creaba al vuelo. */
export function normalizeWorkspace(input: Partial<Workspace>): Workspace {
  const d = emptyWorkspace()
  return {
    ...input,
    portfolio: { ...d.portfolio, ...input.portfolio },
    evidence: { ...d.evidence, ...input.evidence },
  } as Workspace
}

/** Hay datos del usuario (misma regla que hasData de src/sync.mjs). */
export function hasData(ws: Workspace): boolean {
  const p = ws.portfolio
  const e = ws.evidence
  return !!(
    p.companies.length ||
    p.labs.length ||
    p.tasks.length ||
    p.demos.length ||
    e.evidence.length ||
    e.cases.length
  )
}

/** Mismo cálculo que calculateGap de src/app.mjs. */
export function calculateGap(values: EconomicsInputs) {
  const labor = values.hours * values.cost
  const revenue = values.leads * values.ticket * (values.margin / 100)
  const low = labor * 0.35 + revenue * 0.15
  const high = labor * 0.7 + revenue * 0.4
  const mid = (low + high) / 2
  return { ...values, labor, revenue, low, mid, high }
}

/** Ya hay una reserva en ese horario (mismo criterio que lab.mjs). */
export function bookingConflict(lab: Lab, date: string): boolean {
  return lab.rows.some((r) => r.date === date && r.status !== 'Cancelado')
}

/** Valida con validateRecord de @pulso-core y agrega id y fecha. Lanza el mensaje de validación. */
export function buildRecord(
  values: Record<string, unknown>,
  kind: RecordKind,
  ids: { id: string; now: string },
): EvidenceRecord {
  return { ...(validateRecord(values, kind) as Omit<EvidenceRecord, 'id' | 'createdAt'>), id: ids.id, createdAt: ids.now }
}

function withPortfolio(state: Workspace, patch: Partial<Workspace['portfolio']>): Workspace {
  return { ...state, portfolio: { ...state.portfolio, ...patch } }
}

function withEvidence(state: Workspace, patch: Partial<EvidenceData>): Workspace {
  return { ...state, evidence: { ...state.evidence, ...patch } }
}

function mapCompany(state: Workspace, id: string, fn: (c: Company) => Company): Workspace {
  if (!state.portfolio.companies.some((c) => c.id === id)) return state
  return withPortfolio(state, { companies: state.portfolio.companies.map((c) => (c.id === id ? fn(c) : c)) })
}

function editRecords(state: Workspace, kind: RecordKind, id: string, patch: Partial<EvidenceRecord>): Workspace {
  const key = kind === 'case' ? 'cases' : 'evidence'
  return withEvidence(state, {
    [key]: state.evidence[key].map((r) => (r.id === id ? { ...r, ...patch } : r)),
  })
}

function mapLab(state: Workspace, labId: string, fn: (l: Lab) => Lab): Workspace {
  if (!state.portfolio.labs.some((l) => l.id === labId)) return state
  return withPortfolio(state, { labs: state.portfolio.labs.map((l) => (l.id === labId ? fn(l) : l)) })
}

export function reduce(state: Workspace, action: Action): Workspace {
  const p = state.portfolio
  const e = state.evidence
  switch (action.type) {
    case 'company/add':
      if (p.companies.length >= LIMITS.companies) return state
      return withPortfolio(state, { companies: [action.company, ...p.companies] })

    case 'company/update':
      return mapCompany(state, action.id, (c) => ({ ...c, ...action.patch, id: c.id }))
    case 'company/archive':
      return mapCompany(state, action.id, (c) => ({ ...c, pipeline: 'Archivada' }))
    case 'company/restore':
      return mapCompany(state, action.id, (c) => ({ ...c, pipeline: 'Detectada' }))
    case 'company/stage':
      return mapCompany(state, action.id, (c) => ({ ...c, pipeline: action.stage }))
    case 'company/owner':
      return mapCompany(state, action.id, (c) => ({ ...c, owner: action.owner }))
    case 'company/nextContact':
      return mapCompany(state, action.id, (c) => ({ ...c, nextContact: action.date }))

    case 'company/remove': {
      if (!p.companies.some((c) => c.id === action.id)) return state
      // Sin cascada, validateBackup rechaza la evidencia huérfana y el servidor no guarda.
      const analyses = { ...e.analyses }
      const pilots = { ...e.pilots }
      delete analyses[action.id]
      delete pilots[action.id]
      return {
        portfolio: { ...p, companies: p.companies.filter((c) => c.id !== action.id) },
        evidence: {
          ...e,
          evidence: e.evidence.filter((r) => r.companyId !== action.id),
          analyses,
          pilots,
        },
      }
    }

    case 'company/footprint':
      return mapCompany(state, action.id, (c) => ({ ...c, website: action.website, footprint: action.footprint }))
    case 'company/economics':
      return mapCompany(state, action.id, (c) => ({ ...c, economics: calculateGap(action.inputs) as Company['economics'] }))
    case 'company/scenario':
      return mapCompany(state, action.id, (c) => ({ ...c, aiScenario: action.scenario }))
    case 'company/job':
      return mapCompany(state, action.id, (c) => {
        const next = { ...c }
        if (action.jobId) next.aiJob = action.jobId
        else delete next.aiJob
        return next
      })
    case 'company/report':
      return mapCompany(state, action.id, (c) => {
        const next = { ...c, aiReport: action.report }
        delete next.aiJob
        return next
      })
    case 'company/import': {
      const known = new Set(p.companies.map((c) => c.sourceId).filter(Boolean))
      const added: Company[] = []
      for (const c of action.companies) {
        if (!c.sourceId || known.has(c.sourceId)) continue
        if (p.companies.length + added.length >= LIMITS.companies) break
        known.add(c.sourceId)
        added.push(c)
      }
      return added.length ? withPortfolio(state, { companies: [...p.companies, ...added] }) : state
    }

    case 'demo/add': {
      if (p.demos.length >= LIMITS.demos) return state
      const companies = p.companies.map((c) => (c.id === action.demo.companyId ? { ...c, demoId: action.demo.id } : c))
      return withPortfolio(state, { demos: [action.demo, ...p.demos], companies })
    }

    case 'task/add':
      if (p.tasks.length >= LIMITS.tasks) return state
      return withPortfolio(state, { tasks: [action.task, ...p.tasks] })
    case 'task/toggle':
      return withPortfolio(state, {
        tasks: p.tasks.map((t) => (t.id === action.id ? { ...t, status: t.status === 'done' ? 'pending' : 'done' } : t)),
      })
    case 'task/remove':
      return withPortfolio(state, { tasks: p.tasks.filter((t) => t.id !== action.id) })

    case 'record/add': {
      if (e.evidence.length + e.cases.length >= LIMITS.records) return state
      if (action.kind === 'case') return withEvidence(state, { cases: [...e.cases, action.record] })
      return withEvidence(state, { evidence: [...e.evidence, action.record] })
    }
    case 'record/update':
      return editRecords(state, action.kind, action.id, action.patch)
    case 'record/review':
      return editRecords(state, action.kind, action.id, { reviewed: action.reviewed })
    case 'record/remove': {
      const key = action.kind === 'case' ? 'cases' : 'evidence'
      return withEvidence(state, { [key]: e[key].filter((r) => r.id !== action.id) })
    }

    case 'report/emit':
      if (e.reports.length >= LIMITS.reports) return state
      return withEvidence(state, { reports: [...e.reports, action.report] })

    case 'analysis/save':
      return withEvidence(state, { analyses: { ...e.analyses, [action.companyId]: action.analysis } })
    case 'pilot/save':
      return withEvidence(state, { pilots: { ...e.pilots, [action.companyId]: action.pilot } })

    case 'lab/add':
      if (p.labs.length >= LIMITS.labs) return state
      return withPortfolio(state, { labs: [action.lab, ...p.labs] })
    case 'lab/remove':
      return withPortfolio(state, { labs: p.labs.filter((l) => l.id !== action.id) })
    case 'lab/rows':
      if (action.rows.length > LIMITS.labRows) return state
      return mapLab(state, action.labId, (l) => ({ ...l, rows: action.rows, ...(action.at ? { updatedAt: action.at } : {}) }))
    case 'lab/row/add':
      return mapLab(state, action.labId, (l) =>
        l.rows.length >= LIMITS.labRows ? l : { ...l, rows: [action.row, ...l.rows] },
      )
    case 'lab/row/update':
      return mapLab(state, action.labId, (l) => ({
        ...l,
        rows: l.rows.map((r) => (r.id === action.rowId ? { ...r, ...action.patch } : r)),
      }))
    case 'lab/row/remove':
      return mapLab(state, action.labId, (l) => ({ ...l, rows: l.rows.filter((r) => r.id !== action.rowId) }))

    case 'workspace/replace':
      return normalizeWorkspace(action.workspace)
    case 'workspace/importV1':
      return { ...state, portfolio: { ...p, companies: action.companies }, evidence: action.evidence }

    default:
      return state
  }
}
