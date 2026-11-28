import { useReducer } from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import type { Company, Workspace } from '@/data/types'
import { emptyWorkspace, reduce, type Action } from '@/data/workspace'

// El store real arranca la sincronización. Aquí el estado vive en un reducer de prueba que
// usa el mismo reduce() de la app; así podemos comprobar qué quedó guardado.
const store = vi.hoisted(() => ({
  current: undefined as unknown as { state: Workspace; dispatch: (a: Action) => void; sync: { status: string } },
}))
vi.mock('@/data/store', () => ({ usePulso: () => store.current }))

// Paneles y etapa ajenos: se reemplazan por marcadores.
vi.mock('@/features/companies/StageBadge', async () => {
  const { createElement } = await import('react')
  return { StageBadge: ({ stage }: { stage: string }) => createElement('span', null, stage) }
})
vi.mock('@/features/research/ResearchPanel', async () => {
  const { createElement } = await import('react')
  return { ResearchPanel: () => createElement('p', null, 'Panel de investigación') }
})
vi.mock('@/features/benchmark/BenchmarkPanel', async () => {
  const { createElement } = await import('react')
  return { BenchmarkPanel: () => createElement('p', null, 'Panel de benchmark') }
})
vi.mock('@/features/demos/DemoPanel', async () => {
  const { createElement } = await import('react')
  return { DemoPanel: () => createElement('p', null, 'Panel de demo') }
})

// Las filas entran con InView; en jsdom no hay IntersectionObserver, así que están «en vista».
vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>()
  return { ...actual, useInView: () => true }
})

import { Dossier } from './Dossier'

const company: Company = { id: 'a', name: 'Panadería Sol', pipeline: 'Investigando', owner: '', nextContact: '' }

function Harness({ initial }: { initial: Workspace }) {
  const [state, dispatch] = useReducer(reduce, initial)
  store.current = { state, dispatch, sync: { status: 'saved' } }
  return <Dossier companyId="a" />
}

function renderDossier() {
  const base = emptyWorkspace()
  const initial: Workspace = { ...base, portfolio: { ...base.portfolio, companies: [company] } }
  return render(<Harness initial={initial} />)
}

beforeEach(() => {
  window.RIVECT = undefined
})

afterEach(() => {
  cleanup()
})

describe('Dossier', () => {
  it('una observación cargada por v1-record aparece en la lista de evidencia', () => {
    renderDossier()

    const form = document.getElementById('v1-record') as HTMLFormElement
    expect(form).not.toBeNull()
    ;(form.elements.namedItem('title') as HTMLInputElement).value = 'Pedidos por WhatsApp'
    ;(form.elements.namedItem('source') as HTMLInputElement).value = 'Entrevista con la dueña'
    ;(form.elements.namedItem('body') as HTMLTextAreaElement).value = 'Los pedidos llegan por WhatsApp y se cargan a mano.'
    fireEvent.submit(form)

    const list = document.getElementById('v1-records') as HTMLElement
    expect(within(list).getByText('Pedidos por WhatsApp')).toBeTruthy()
    expect(store.current.state.evidence.evidence).toHaveLength(1)
    expect(store.current.state.evidence.evidence[0]).toMatchObject({ companyId: 'a', type: 'hipótesis', reviewed: false })
  })

  it('una tarea se agrega y después se completa', () => {
    renderDossier()

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Tareas' }))
    const form = document.getElementById('task-form') as HTMLFormElement
    expect(form).not.toBeNull()
    ;(form.elements.namedItem('title') as HTMLInputElement).value = 'Llamar al dueño'
    fireEvent.submit(form)

    const pending = screen.getByLabelText('Tareas pendientes')
    expect(within(pending).getByText('Llamar al dueño')).toBeTruthy()
    expect(store.current.state.portfolio.tasks).toHaveLength(1)
    expect(store.current.state.portfolio.tasks[0].status).toBe('pending')

    fireEvent.click(within(pending).getByRole('button', { name: 'Cambiar estado' }))

    expect(store.current.state.portfolio.tasks[0].status).toBe('done')
    expect(within(screen.getByLabelText('Tareas completadas')).getByText('Llamar al dueño')).toBeTruthy()
  })
})
