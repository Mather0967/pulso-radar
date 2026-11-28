import { useState, type FormEvent } from 'react'
import { calculateScenarios } from '@pulso-core/analysis-core.mjs'
import type { Company } from '@/data/types'
import type { Action } from '@/data/store'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { INPUT_KEYS, INPUT_LABELS, type Finance } from './finance'

/** Formulario de supuestos (vista vieja: data-ar-finance). Guarda los escenarios y sus supuestos. */
export function ScenarioForm({
  company,
  finance,
  canEdit,
  dispatch,
  onStatus,
}: {
  company: Company
  finance: Finance
  canEdit: boolean
  dispatch: (action: Action) => void
  onStatus: (text: string) => void
}) {
  const [error, setError] = useState<string | null>(null)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const form = new FormData(event.currentTarget)
      const inputs = Object.fromEntries(INPUT_KEYS.map((key) => [key, form.get(key)]))
      const assumptions = finance.assumptions.map((item, index) => ({
        ...item,
        reduction: Number(form.get(`reduction${index}`)),
        recovery: Number(form.get(`recovery${index}`)),
      }))
      const next = calculateScenarios(inputs, assumptions) as unknown as Finance
      dispatch({
        type: 'company/scenario',
        id: company.id,
        // Los campos vacíos quedan null (dato pendiente). AIScenario los tipa como number: se guarda tal cual.
        scenario: {
          inputs: next.inputs as unknown as Record<string, number>,
          assumptions: next.assumptions,
          updatedAt: new Date().toISOString(),
        },
      })
      setError(null)
      onStatus('Escenarios recalculados. Los supuestos siguen pendientes de validación.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'No se pudieron recalcular los escenarios.')
    }
  }

  // Los valores vienen de los datos guardados; la clave cambia al guardar o editar Planificación para reiniciar el formulario.
  const formKey = `${company.id}-${company.aiScenario?.updatedAt ?? 'base'}-${JSON.stringify(company.economics ?? null)}`

  return (
    <form key={formKey} onSubmit={submit} data-ar-finance className="space-y-5">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {INPUT_KEYS.map((key) => {
          const [label, unit] = INPUT_LABELS[key]
          const percent = key === 'margin' || key === 'conversion' || key === 'cashShare'
          return (
            <label key={key} className="grid gap-1.5 text-caption text-[#8AA2B0]">
              <span>
                {label} <small>{unit}</small>
              </span>
              <Input
                name={key}
                type="number"
                step="any"
                min={key === 'currentProfit' ? undefined : 0}
                max={percent ? 100 : undefined}
                placeholder="Sin dato"
                defaultValue={finance.inputs[key] ?? ''}
                disabled={!canEdit}
              />
            </label>
          )
        })}
      </div>
      <p className="text-caption text-[#8AA2B0]">
        Los valores heredados de Escenarios son supuestos, no cifras verificadas. Cero significa cero; vacío significa
        desconocido. El margen debe excluir los gastos fijos que se computen aparte. Usá reducción de gasto real = 0 % si
        el tiempo se reinvierte en otras tareas.
      </p>

      <div className="grid gap-3 md:grid-cols-3">
        {finance.assumptions.map((item, index) => (
          <fieldset key={item.id} className="surface rounded-control p-3">
            <legend className="px-1 text-caption text-foreground">{item.label}</legend>
            <label className="mt-1 grid gap-1.5 text-caption text-[#8AA2B0]">
              Reducción de tiempo (%)
              <Input name={`reduction${index}`} type="number" min={0} max={100} step="any" defaultValue={item.reduction} disabled={!canEdit} />
            </label>
            <label className="mt-2 grid gap-1.5 text-caption text-[#8AA2B0]">
              Recuperación de oportunidades (%)
              <Input name={`recovery${index}`} type="number" min={0} max={100} step="any" defaultValue={item.recovery} disabled={!canEdit} />
            </label>
          </fieldset>
        ))}
      </div>
      <p className="text-caption text-[#8AA2B0]">
        20/40/60 % y 10/25/40 % son puntos de partida ilustrativos, no resultados de empresas multinacionales.
      </p>
      {error && (
        <p role="alert" className="text-caption text-[#FF762E]">
          {error}
        </p>
      )}
      <Button type="submit" variant="secondary" className="min-h-11" disabled={!canEdit}>
        Recalcular y guardar supuestos
      </Button>
    </form>
  )
}
