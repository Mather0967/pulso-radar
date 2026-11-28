import { useMemo, useState, type FormEvent } from 'react'
import { usePulso } from '@/data/store'
import type { Company, Economics } from '@/data/types'
import { useAccess } from '@/lib/access'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { AnimatedNumber } from '@/components/motion-primitives/animated-number'
import { ScenarioSection } from './ScenarioSection'
import { referencesFor } from './references'
import { money } from './finance'

/** Valores de la vista vieja cuando la empresa todavía no tiene brecha calculada. */
const DEFAULTS = { hours: 40, cost: 8, leads: 10, ticket: 35, margin: 35 }

const NEW_GAP_TITLE = 'Escenario de planificación'
const EMPTY_GAP =
  'Ingresá tus supuestos para calcular costos declarados. El ahorro se valida con una medición antes/después.'

function Hero({ economics }: { economics: Economics }) {
  return (
    <>
      <div className="rounded-control border border-hairline-strong p-5">
        <span className="eyebrow">COSTO DE HORAS DECLARADAS / MES</span>
        <strong className="mt-2 block text-display font-semibold tabular-nums text-foreground">
          USD <AnimatedNumber value={Math.round(economics.labor)} />
        </strong>
        <small className="text-caption text-[#8AA2B0]">
          {economics.hours} horas × {money(economics.cost)} por hora
        </small>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="surface rounded-control p-3">
          <b className="block text-title tabular-nums text-foreground">{money(economics.revenue)}</b>
          <span className="text-caption text-[#8AA2B0]">Margen del escenario de oportunidades declaradas</span>
        </div>
        <div className="surface rounded-control p-3">
          <b className="block text-title tabular-nums text-foreground">{economics.margin}%</b>
          <span className="text-caption text-[#8AA2B0]">Margen ingresado</span>
        </div>
        <div className="surface rounded-control p-3">
          <b className="block text-title text-foreground">Pendiente</b>
          <span className="text-caption text-[#8AA2B0]">Ahorro validado con el piloto</span>
        </div>
      </div>
      <p className="mt-4 text-caption text-[#8AA2B0]">
        Estas cifras dependen de los datos ingresados. No prueban pérdidas, demanda ni dinero recuperable. Registrá la
        fuente de las cifras en el expediente y usá el piloto para medir resultados reales.
      </p>
    </>
  )
}

/**
 * Modelo económico y escenarios (vista `benchmark` y pestaña Benchmark del expediente).
 * La brecha la calcula el reducer (calculateGap) a partir de los supuestos del formulario.
 */
export function BenchmarkPanel({ companyId }: { companyId: string }) {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const company: Company | null = state.portfolio.companies.find((c) => c.id === companyId) ?? null
  const [status, setStatus] = useState<string | null>(null)

  const references = useMemo(() => referencesFor(company?.sector), [company?.sector])

  if (!company) {
    return <div className="surface rounded-card p-5 text-body text-[#8AA2B0]">Agregá una empresa primero.</div>
  }

  const base = company.economics ?? DEFAULTS
  // Al guardar, el formulario se reinicia con los valores persistidos.
  const formKey = `${company.id}-${JSON.stringify(company.economics ?? null)}`

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (name: string) => Number(form.get(name) || 0)
    dispatch({
      type: 'company/economics',
      id: companyId,
      inputs: {
        hours: Math.max(0, read('hours')),
        cost: Math.max(0, read('cost')),
        leads: Math.max(0, read('leads')),
        ticket: Math.max(0, read('ticket')),
        margin: Math.min(100, Math.max(0, read('margin'))),
      },
    })
    setStatus('Brecha calculada con supuestos visibles.')
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="surface rounded-card p-5">
          <p className="eyebrow">MODELO ECONÓMICO</p>
          <h2 className="mt-1 text-headline font-semibold text-foreground">Supuestos editables</h2>
          <form id="economics-form" key={formKey} onSubmit={submit} className="mt-4 space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <label className="grid gap-1.5 text-caption text-[#8AA2B0]">
                Horas manuales / mes
                <Input id="manual-hours" name="hours" type="number" min={0} defaultValue={base.hours} disabled={!canEdit} />
              </label>
              <label className="grid gap-1.5 text-caption text-[#8AA2B0]">
                Costo por hora (USD)
                <Input id="hour-cost" name="cost" type="number" min={0} defaultValue={base.cost} disabled={!canEdit} />
              </label>
              <label className="grid gap-1.5 text-caption text-[#8AA2B0]">
                Oportunidades perdidas / mes
                <Input id="missed-leads" name="leads" type="number" min={0} defaultValue={base.leads} disabled={!canEdit} />
              </label>
              <label className="grid gap-1.5 text-caption text-[#8AA2B0]">
                Ticket promedio (USD)
                <Input id="average-ticket" name="ticket" type="number" min={0} defaultValue={base.ticket} disabled={!canEdit} />
              </label>
            </div>
            <label className="grid gap-1.5 text-caption text-[#8AA2B0]">
              Margen bruto estimado (%)
              <Input id="gross-margin" name="margin" type="number" min={0} max={100} defaultValue={base.margin} disabled={!canEdit} />
            </label>
            <Button type="submit" className="min-h-11 w-full" disabled={!canEdit}>
              Calcular brecha
            </Button>
          </form>
        </section>

        <section className="surface rounded-card p-5 lg:col-span-2">
          <p className="eyebrow">BRECHA DE AUTOMATIZACIÓN</p>
          <h2 id="gap-title" className="mt-1 text-headline font-semibold text-foreground">
            {company.name || NEW_GAP_TITLE}
          </h2>
          <div id="gap-result" className="mt-4">
            {company.economics ? (
              <Hero economics={company.economics} />
            ) : (
              <p className="text-body text-[#8AA2B0]">{EMPTY_GAP}</p>
            )}
          </div>
          <p role="status" className="mt-4 text-caption text-[#8AA2B0]">
            {status ?? ''}
          </p>
        </section>
      </div>

      <section className="surface rounded-card p-5" aria-labelledby="benchmark-title">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">REFERENTES INTERNACIONALES</p>
            <h2 id="benchmark-title" className="text-headline font-semibold text-foreground">
              Patrones que ya existen
            </h2>
          </div>
          <Badge variant="outline">Comparación funcional, no equivalencia de escala</Badge>
        </div>
        <div id="benchmark-cards" className="grid gap-4 md:grid-cols-3">
          {references.map((ref) => (
            <article key={ref.name} className="surface rounded-control p-4">
              <p className="eyebrow">REFERENTE FUNCIONAL</p>
              <h3 className="mt-1 text-body font-semibold text-foreground">{ref.name}</h3>
              <p className="mt-2 text-caption text-foreground">
                <b>Patrón:</b> {ref.pattern}
              </p>
              <p className="mt-1 text-caption text-foreground">
                <b>Aplicación posible:</b> {ref.fit}.
              </p>
              <a
                href={ref.source}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-caption text-primary underline-offset-4 hover:underline"
              >
                Ver fuente oficial
              </a>
            </article>
          ))}
        </div>
      </section>

      <ScenarioSection company={company} canEdit={canEdit} dispatch={dispatch} />
    </div>
  )
}
