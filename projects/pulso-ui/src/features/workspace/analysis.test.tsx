import { useReducer, type ReactNode } from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import type { Company, Workspace } from '@/data/types'
import { emptyWorkspace, reduce, type Action } from '@/data/workspace'

// Igual que dossier.test.tsx: el store real arranca la sincronización, así que aquí el estado vive
// en un reducer de prueba con el mismo reduce() de la app. Guardamos cada acción despachada.
const store = vi.hoisted(() => ({
  current: undefined as unknown as { state: Workspace; dispatch: (a: Action) => void; sync: { status: string } },
  dispatched: [] as Action[],
}))
vi.mock('@/data/store', () => ({ usePulso: () => store.current }))

import { AnalysisPanel } from './AnalysisPanel'
import { PilotPanel } from './PilotPanel'
import { ReportsPanel } from './ReportsPanel'
import { makeReport } from '@pulso-core/evidence.mjs'
import type { EvidenceRecord, Report } from '@/data/types'

const company: Company = { id: 'a', name: 'Panadería Sol', pipeline: 'Investigando' }

// La UI se construye en cada render: si fuera el mismo elemento, React no volvería a pintar las vistas tras un despacho.
function Harness({ ui, seed }: { ui: () => ReactNode; seed?: (w: Workspace) => Workspace }) {
  const base = emptyWorkspace()
  const raw: Workspace = { ...base, portfolio: { ...base.portfolio, companies: [company] } }
  const initial = seed ? seed(raw) : raw
  const [state, rawDispatch] = useReducer(reduce, initial)
  store.current = {
    state,
    dispatch: (a: Action) => {
      store.dispatched.push(a)
      rawDispatch(a)
    },
    sync: { status: 'saved' },
  }
  return <>{ui()}</>
}

function setField(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

beforeEach(() => {
  store.dispatched = []
  window.RIVECT = undefined
})

afterEach(() => {
  cleanup()
})

describe('AnalysisPanel', () => {
  it('guardar el análisis despacha analysis/save y el informe incluye la síntesis', () => {
    render(
      <Harness
        ui={() => (
          <>
            <AnalysisPanel companyId="a" />
            <ReportsPanel company={company} />
          </>
        )}
      />,
    )

    setField('Problema observado', 'Los pedidos llegan por WhatsApp y se cargan a mano.')
    setField('Próxima prueba y responsable', 'Piloto de dos semanas con Ana.')
    fireEvent.submit(document.getElementById('v1-analysis') as HTMLFormElement)

    const save = store.dispatched.find((a) => a.type === 'analysis/save')
    expect(save).toMatchObject({
      type: 'analysis/save',
      companyId: 'a',
      analysis: {
        problem: 'Los pedidos llegan por WhatsApp y se cargan a mano.',
        next: 'Piloto de dos semanas con Ana.',
        similarities: '',
        caseIds: [],
      },
    })
    expect(store.current.state.evidence.analyses.a.problem).toBe('Los pedidos llegan por WhatsApp y se cargan a mano.')

    fireEvent.click(document.getElementById('v1-report-create') as HTMLButtonElement)

    const [report] = store.current.state.evidence.reports
    expect(report).toBeDefined()
    expect(report.analysis.problem).toBe('Los pedidos llegan por WhatsApp y se cargan a mano.')
    expect(report.analysis.next).toBe('Piloto de dos semanas con Ana.')
    expect(report.ready).toBe(false)
    expect(report.missing).toContain('Completar similitudes.')
    expect(document.querySelector('article')?.textContent).toContain('Los pedidos llegan por WhatsApp y se cargan a mano.')
  })

  it('en modo solo lectura no hay botón de guardar ni campos editables', () => {
    window.RIVECT = { id: 'test', csrf: 'test', access: 'viewer' }
    render(
      <Harness
        ui={() => (
          <>
            <AnalysisPanel companyId="a" />
            <PilotPanel companyId="a" />
          </>
        )}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Guardar análisis' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Guardar medición' })).toBeNull()
    expect((screen.getByLabelText('Problema observado') as HTMLTextAreaElement).disabled).toBe(true)
    expect((screen.getByLabelText('Tiempo manual antes (min/ciclo)') as HTMLInputElement).disabled).toBe(true)
  })
})

describe('PilotPanel', () => {
  it('no valida la medición sin método documentado y la guarda cuando está completa', () => {
    render(<Harness ui={() => <PilotPanel companyId="a" />} />)

    expect(screen.getByRole('heading', { name: 'Piloto pendiente' })).toBeTruthy()

    setField('Referencia de oportunidad real / evidencia del piloto', 'Pedido real del 12/11')
    setField('Tiempo manual antes (min/ciclo)', '10')
    setField('Tiempo con Pulso (min/ciclo)', '4')
    fireEvent.click(screen.getByRole('checkbox', { name: 'El equipo verificó las mediciones y el resultado' }))
    fireEvent.submit(document.getElementById('v1-pilot') as HTMLFormElement)

    // Validado sin método de medición: no se despacha nada.
    expect(store.dispatched.some((a) => a.type === 'pilot/save')).toBe(false)

    setField('Tarea, fecha, condiciones y método de medición', 'Cargar un pedido, cronómetro, 12/11')
    fireEvent.submit(document.getElementById('v1-pilot') as HTMLFormElement)

    expect(store.dispatched.find((a) => a.type === 'pilot/save')).toMatchObject({
      type: 'pilot/save',
      companyId: 'a',
      pilot: { reference: 'Pedido real del 12/11', before: '10', after: '4', validated: true },
    })
    expect(screen.getByText('6 min')).toBeTruthy()
  })
})

const rec = (over: Partial<EvidenceRecord>): EvidenceRecord =>
  ({ id: 'e1', companyId: 'a', title: 'Pedidos por WhatsApp', body: 'Se cargan a mano.', source: 'Entrevista', date: '2026-01-01', type: 'hecho', reviewed: true, ...over }) as EvidenceRecord

describe('Proponer análisis con IA', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sin casos ni evidencia el botón está deshabilitado y dice por qué', () => {
    render(<Harness ui={() => <AnalysisPanel companyId="a" />} />)
    expect((screen.getByRole('button', { name: 'Proponer análisis con los casos seleccionados' }) as HTMLButtonElement).disabled).toBe(true)
    expect(screen.getByText(/Marcá al menos un caso/)).toBeTruthy()
  })

  it('muestra el borrador y «Cargar en el formulario» rellena sin guardar', async () => {
    const result = {
      problem: 'Problema IA', similarities: 'Sim IA', differences: 'Dif IA', hypothesis: 'Hip IA',
      missing: 'Falta IA', alternatives: 'Alt IA', next: 'Sig IA', caseIds: ['c1'],
      citations: [{ recordId: 'e1', quote: 'Se cargan a mano' }],
    }
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ result }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    render(
      <Harness
        seed={(w) => ({ ...w, evidence: { ...w.evidence, evidence: [rec({})], cases: [rec({ id: 'c1', companyId: undefined, title: 'Caso Y' })] } })}
        ui={() => <AnalysisPanel companyId="a" />}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Proponer análisis con los casos seleccionados' }))
    await screen.findByText('Borrador propuesto · no guardado')
    const body = JSON.parse((fetchMock.mock.calls[0] as unknown as [string, { body: string }])[1].body)
    expect(body.mode).toBe('relate')
    expect(body.records.map((r: { kind: string }) => r.kind)).toEqual(['evidence'])
    expect(store.dispatched.some((a) => a.type === 'analysis/save')).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Cargar en el formulario para revisar' }))
    await waitFor(() => expect((screen.getByLabelText('Hipótesis de mejora (sin puntajes)') as HTMLTextAreaElement).value).toBe('Hip IA'))
    expect((screen.getByLabelText('Problema observado') as HTMLTextAreaElement).value).toContain('Problema IA')
    expect((screen.getByLabelText('Problema observado') as HTMLTextAreaElement).value).toContain('Referencias propuestas por IA')
    expect(store.dispatched.some((a) => a.type === 'analysis/save')).toBe(false)
  })
})

describe('Versión del informe y piloto', () => {
  it('cambiar la versión elegida cambia el estado del piloto', () => {
    const today = new Date().toISOString().slice(0, 10)
    const full = { problem: 'p', similarities: 's', differences: 'd', hypothesis: 'h', missing: 'm', alternatives: 'a', next: 'n', caseIds: ['c1'] }
    const seed = (w: Workspace): Workspace => {
      const evidence = [rec({ date: today })]
      const cases = [rec({ id: 'c1', companyId: undefined, date: today })]
      const ready = makeReport({ company, evidence, cases, analysis: full, pilot: null }) as Report
      const draft = { ...ready, id: 'r2', createdAt: '2999-01-01T00:00:00.000Z', ready: false }
      return { ...w, evidence: { ...w.evidence, evidence, cases, analyses: { a: full }, reports: [{ ...ready, id: 'r1' }, draft] } }
    }
    const Both = ({ id }: { id?: string }) => <PilotPanel companyId="a" reportId={id} />
    const { rerender } = render(<Harness seed={seed} ui={() => <Both />} />)
    const checks = () => Array.from(document.querySelectorAll('section[aria-labelledby="pilot-status-title"] li')).map((li) => li.textContent)
    const latest = checks()
    expect(latest.length).toBeGreaterThan(0)
    rerender(<Harness seed={seed} ui={() => <Both id="r1" />} />)
    expect(checks()).not.toEqual(latest)
    rerender(<Harness seed={seed} ui={() => <Both id="no-existe" />} />)
    expect(checks()).toEqual(latest)
  })
})
