import { TasksPanel } from '@/features/workspace/TasksPanel'
import { useMemo } from 'react'
import { usePulso } from '@/data/store'
import { useAccess } from '@/lib/access'
import { useRoute } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { MetricsRow } from './MetricsRow'
import { PriorityList } from './PriorityList'
import { PortfolioMap } from './PortfolioMap'
import { summarize } from './metrics'

const METHOD_STEPS = ['Mapear huella y proceso', 'Cuantificar la brecha', 'Mostrar una demo mínima']

/** Inicio (`command`): cifras de oportunidad, cola priorizada y mapa de cartera. Solo lectura. */
export default function CommandView() {
  const { state } = usePulso()
  const { canEdit } = useAccess()
  const { go } = useRoute()
  const { companies, demos } = state.portfolio

  const summary = useMemo(() => summarize(companies, demos), [companies, demos])

  return (
    <div id="command-view" className="space-y-6">
      <MetricsRow total={summary.total} companies={summary.companies} ready={summary.ready} demos={summary.demos} />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="surface rounded-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">SIGUIENTE MEJOR ACCIÓN</p>
              <h2 className="text-headline font-semibold text-foreground">Cola priorizada</h2>
            </div>
            <span className="shrink-0 rounded-full border border-hairline px-3 py-1 text-caption text-[#8AA2B0]">
              Impacto × evidencia
            </span>
          </div>
          <PriorityList ranked={summary.ranked} canEdit={canEdit} />
        </section>

        <section className="surface rounded-card p-5">
          <p className="eyebrow">MÉTODO PULSO</p>
          <h2 className="mt-1 text-headline font-semibold text-foreground">Dato → hipótesis → prueba.</h2>
          <ol className="mt-4 space-y-3">
            {METHOD_STEPS.map((step, index) => (
              <li key={step} className="flex items-center gap-3 text-body text-foreground">
                <b className="w-6 text-caption tabular-nums text-[#8AA2B0]">{String(index + 1).padStart(2, '0')}</b>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-caption text-[#8AA2B0]">Nunca presentamos una estimación como dinero perdido confirmado.</p>
        </section>

        <section className="surface rounded-card p-5 lg:col-span-2">
          <div className="mb-4">
            <p className="eyebrow">MAPA DE CARTERA</p>
            <h2 className="text-headline font-semibold text-foreground">Madurez digital vs. oportunidad</h2>
          </div>
          <PortfolioMap ranked={summary.ranked} />
        </section>

        <section className="surface rounded-card p-5">
          <p className="eyebrow">AUTONOMÍA</p>
          <h2 className="mt-1 text-headline font-semibold text-foreground">Agente en espera</h2>
          <p className="mt-2 text-body text-[#8AA2B0]">
            Conectá Gemini para consultar tus fuentes y preparar borradores que puedas revisar.
          </p>
          <Button variant="secondary" className="mt-4 w-full" onClick={() => go('agent')}>
            Configurar IA segura
          </Button>
        </section>
      </div>
      <section className="surface rounded-card p-5" aria-label="Tareas">
        <TasksPanel />
      </section>
    </div>
  )
}
