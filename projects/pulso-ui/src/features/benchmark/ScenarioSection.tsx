import { useMemo, useState } from 'react'
import type { Company } from '@/data/types'
import type { Action } from '@/data/store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { downloadText } from '@/features/research/download'
import { ScenarioCharts } from './ScenarioCharts'
import { ScenarioForm } from './ScenarioForm'
import { HoursFigure, MoneyFigure } from './Figures'
import { financeOf, INPUT_LABELS, num, type Finance, type ScenarioRow } from './finance'
import { scenarioCSV } from './csv'

/** Ecuación de la tabla: [etiqueta, campo antes, campo después, unidad]. Igual que la vista vieja. */
const TABLE_ROWS: [string, keyof ScenarioRow | null, keyof ScenarioRow, 'usd' | 'h' | 'meses'][] = [
  ['Horas manuales / mes', 'hoursBefore', 'hoursAfter', 'h'],
  ['Horas liberadas / mes', null, 'hoursSaved', 'h'],
  ['Valor de capacidad (no efectivo)', null, 'capacityValue', 'usd'],
  ['Ahorro efectivo / mes', null, 'cashSavings', 'usd'],
  ['Contribución por oportunidades / mes', null, 'contribution', 'usd'],
  ['Costo recurrente / mes', null, 'monthlyCost', 'usd'],
  ['Cambio operativo / mes', null, 'monthlyDelta', 'usd'],
  ['Resultado operativo modelado', 'profitBefore', 'profitAfter', 'usd'],
  ['Recuperación de implementación', null, 'paybackMonths', 'meses'],
]

function cell(value: unknown, unit: string): string {
  const n = value as number | null
  if (unit === 'usd') return n === null ? 'Pendiente' : 'USD ' + num(n)
  return num(n) + (n === null ? '' : ' ' + unit)
}

/** Escenarios conservador, base y optimista: supuestos editables, gráficos, tabla y exportación. */
export function ScenarioSection({
  company,
  canEdit,
  dispatch,
}: {
  company: Company
  canEdit: boolean
  dispatch: (action: Action) => void
}) {
  const [status, setStatus] = useState<string | null>(null)

  const result = useMemo<{ finance: Finance | null; error: string | null }>(() => {
    try {
      return { finance: financeOf(company), error: null }
    } catch (error) {
      return { finance: null, error: error instanceof Error ? error.message : 'Los supuestos guardados no son válidos.' }
    }
  }, [company])

  const { finance, error } = result

  function exportCSV() {
    if (!finance) return
    downloadText('pulso-escenarios.csv', scenarioCSV(finance, company.name), 'text/csv;charset=utf-8')
  }

  function exportJSON() {
    if (!finance) return
    const payload = {
      company: company.name,
      economics: company.economics ?? null,
      scenario: finance,
      exportedAt: new Date().toISOString(),
    }
    downloadText('pulso-escenarios.json', JSON.stringify(payload, (_key, value) => (typeof value === 'number' && !Number.isInteger(value) ? Math.round(value * 100) / 100 : value), 2), 'application/json')
  }

  return (
    <section className="surface rounded-card p-5" aria-labelledby="scenario-title">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 id="scenario-title" className="text-headline font-semibold text-foreground">
          03 · Actual vs. automatizado
        </h3>
        <Badge variant="outline" className="h-auto whitespace-normal py-0.5">Escenarios por validar · USD / mes</Badge>
      </div>
      <p className="text-body text-foreground">
        Tiempo liberado y ahorro efectivo son distintos. El valor de capacidad no se suma a la ganancia. Para comparar el
        resultado operativo antes y después, cargá el resultado actual y todos los costos.
      </p>

      <details className="mt-4" open={!company.aiScenario}>
        <summary className="cursor-pointer text-body font-semibold text-foreground">Editar datos y supuestos</summary>
        <div className="mt-4">
          {finance ? (
            <ScenarioForm company={company} finance={finance} canEdit={canEdit} dispatch={dispatch} onStatus={setStatus} />
          ) : (
            <p role="alert" className="text-caption text-[#FF762E]">
              {error}
            </p>
          )}
        </div>
      </details>

      <p role="status" className="mt-3 text-caption text-ink-3">
        {status ?? ''}
      </p>

      {finance && (
        <div className="mt-5 space-y-5">
          {finance.missing.length > 0 && (
            <div className="rounded-control border border-hairline-strong p-4">
              <b className="text-foreground">Comparación parcial</b>
              <p className="mt-1 text-caption text-ink-3">
                Falta: {finance.missing.map((key) => INPUT_LABELS[key][0]).join(', ')}. Las celdas
                pendientes no equivalen a cero.
              </p>
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-3">
            {finance.scenarios.map((scenario) => (
              <article key={scenario.id} className="surface rounded-control p-4">
                <p className="eyebrow">{scenario.label.toUpperCase()}</p>
                <p className="mt-2 text-caption text-ink-3">Cambio operativo / mes</p>
                <div className="text-title font-semibold tabular-nums text-foreground">
                  <MoneyFigure value={scenario.monthlyDelta} />
                </div>
                <p className="mt-3 text-caption text-ink-3">Horas liberadas / mes</p>
                <div className="text-body font-semibold text-foreground">
                  <HoursFigure value={scenario.hoursSaved} />
                </div>
              </article>
            ))}
          </div>

          {/* Con supuestos incompletos la tabla es casi toda «Pendiente»: el detalle queda plegado. */}
          <details className="group" open={finance.missing.length === 0}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-body font-semibold text-foreground [&::-webkit-details-marker]:hidden">
              <span aria-hidden="true" className="text-ink-3 transition-transform group-open:rotate-90">›</span>
              Ver detalle de la proyección
            </summary>
            <div className="mt-4 space-y-5">
          <ScenarioCharts finance={finance} />

          <div className="overflow-x-auto rounded-control border border-hairline">
            <table className="w-full min-w-[32rem] text-left text-caption">
              <caption className="p-3 text-left text-ink-3">
                Proyección mensual; no demuestra pérdidas actuales ni resultados garantizados
              </caption>
              <thead>
                <tr className="border-b border-hairline text-foreground">
                  <th scope="col" className="p-3 font-semibold">
                    Métrica
                  </th>
                  {finance.scenarios.map((s) => (
                    <th key={s.id} scope="col" className="p-3 font-semibold">
                      {s.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TABLE_ROWS.map(([label, before, after, unit]) => (
                  <tr key={label} className="border-b border-hairline last:border-0">
                    <th scope="row" className="p-3 font-normal text-foreground">
                      {label}
                    </th>
                    {finance.scenarios.map((s) => (
                      <td key={s.id} className="p-3 tabular-nums text-foreground">
                        {before ? `${cell(s[before], unit)} → ` : ''}
                        {cell(s[after], unit)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-caption text-ink-3">
            Sin beneficio mensual positivo, no hay plazo de recuperación calculable. La proyección excluye impuestos,
            financiación y cambios de demanda; validá los supuestos y medí el costo total en el piloto.
          </p>
            </div>
          </details>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" className="min-h-11" onClick={exportCSV}>
              Exportar escenarios CSV
            </Button>
            <Button type="button" variant="secondary" className="min-h-11" onClick={exportJSON}>
              Exportar escenarios JSON
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
