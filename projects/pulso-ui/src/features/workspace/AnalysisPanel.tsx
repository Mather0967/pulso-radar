import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { usePulso } from '@/data/store'
import type { Analysis } from '@/data/types'
import { useAccess } from '@/lib/access'
import { alertsFor } from '@pulso-core/evidence.mjs'
import { EMPTY_ANALYSIS } from './fields'

const TEXT_MAX_CHARS = 12_000

type TextField = Exclude<keyof Analysis, 'caseIds'>

// Mismos campos, en el mismo orden y con los mismos textos que el formulario de análisis de la app vieja (workspace.mjs).
const TEXT_FIELDS: { name: TextField; label: string }[] = [
  { name: 'problem', label: 'Problema observado' },
  { name: 'similarities', label: 'Similitudes funcionales' },
  { name: 'differences', label: 'Diferencias y límites de aplicación' },
  { name: 'hypothesis', label: 'Hipótesis de mejora (sin puntajes)' },
  { name: 'missing', label: 'Datos que faltan y preguntas para la reunión' },
  { name: 'alternatives', label: 'Alternativas y condiciones' },
  { name: 'next', label: 'Próxima prueba y responsable' },
]

/** Síntesis revisada por el equipo: análisis por empresa que luego alimenta el informe (makeReport). */
export function AnalysisPanel({ companyId }: { companyId: string }) {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const analysis: Analysis = state.evidence.analyses[companyId] ?? (EMPTY_ANALYSIS as Analysis)
  const [caseIds, setCaseIds] = useState<string[]>(analysis.caseIds ?? [])

  const records = state.evidence.evidence.filter((r) => r.companyId === companyId)
  const linkedCases = state.evidence.cases.filter((c) => (analysis.caseIds ?? []).includes(c.id))
  const alerts = alertsFor([...records, ...linkedCases]) as { id: string; title: string; reason: string; date: string }[]
  const reviewedFacts = records.filter((r) => r.reviewed && r.type === 'hecho').length
  const toValidate = records.filter((r) => !r.reviewed || r.type !== 'hecho').length

  const toggleCase = (id: string, checked: boolean) => {
    setCaseIds((current) => (checked ? [...current.filter((x) => x !== id), id] : current.filter((x) => x !== id)))
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canEdit) return
    const data = new FormData(e.currentTarget)
    const next: Analysis = {
      problem: String(data.get('problem') ?? ''),
      similarities: String(data.get('similarities') ?? ''),
      differences: String(data.get('differences') ?? ''),
      hypothesis: String(data.get('hypothesis') ?? ''),
      missing: String(data.get('missing') ?? ''),
      alternatives: String(data.get('alternatives') ?? ''),
      next: String(data.get('next') ?? ''),
      caseIds,
    }
    dispatch({ type: 'analysis/save', companyId, analysis: next })
    toast.success('Análisis guardado.')
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className="surface flex flex-col gap-4 rounded-card p-5" aria-labelledby="analysis-base-title">
        <div className="flex flex-col gap-1">
          <p className="eyebrow">EVIDENCIA ANTES QUE DIAGNÓSTICO</p>
          <h3 id="analysis-base-title" className="text-headline text-ink">
            Base del análisis
          </h3>
        </div>
        <p className="text-body text-ink-2">
          {reviewedFacts} hechos locales revisados. {toValidate} observaciones por validar.
        </p>
        <p className="text-caption text-ink-2">
          Lo local observado tiene mayor peso comercial. Un caso internacional amplía una hipótesis y requiere explicar diferencias.
        </p>
        {alerts.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {alerts.map((a, i) => (
              <li key={`${a.id}-${i}`} className="rounded-control border-l-2 border-primary p-3">
                <p className="text-body font-medium text-ink">{a.title}</p>
                <p className="text-caption text-ink-2">
                  {a.reason} · {a.date}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-caption text-ink-2">Sin alertas de revisión en las fuentes vinculadas.</p>
        )}
        <p className="text-caption text-ink-2">
          Estas alertas se calculan al abrir el expediente. No hay monitoreo masivo ni envíos automáticos.
        </p>
      </section>

      <section className="surface flex flex-col gap-5 rounded-card p-5" aria-labelledby="analysis-form-title">
        <div className="flex flex-col gap-1">
          <p className="eyebrow">SÍNTESIS REVISADA POR EL EQUIPO</p>
          <h3 id="analysis-form-title" className="text-headline text-ink">
            Conectar sin asumir equivalencia
          </h3>
        </div>

        <form id="v1-analysis" className="flex flex-col gap-4" onSubmit={onSubmit}>
          {TEXT_FIELDS.slice(0, 1).map((f) => (
            <AnalysisTextField key={f.name} field={f} value={analysis[f.name]} disabled={!canEdit} />
          ))}

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-body text-ink">Casos vinculados</legend>
            {state.evidence.cases.length > 0 ? (
              state.evidence.cases.map((c) => (
                <div key={c.id} className="flex items-center gap-3">
                  <Checkbox
                    id={`analysis-case-${c.id}`}
                    checked={caseIds.includes(c.id)}
                    disabled={!canEdit}
                    onCheckedChange={(checked) => toggleCase(c.id, checked === true)}
                  />
                  <Label htmlFor={`analysis-case-${c.id}`} className="text-body font-normal text-ink">
                    {c.title} · {c.date}
                  </Label>
                </div>
              ))
            ) : (
              <p className="text-caption text-ink-2">Agregá casos en Biblioteca.</p>
            )}
          </fieldset>

          {TEXT_FIELDS.slice(1).map((f) => (
            <AnalysisTextField key={f.name} field={f} value={analysis[f.name]} disabled={!canEdit} />
          ))}

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit">Guardar análisis</Button>
            </div>
          )}
        </form>
      </section>
    </div>
  )
}

function AnalysisTextField({ field, value, disabled }: { field: { name: TextField; label: string }; value: string; disabled: boolean }) {
  const id = `analysis-${field.name}`
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{field.label}</Label>
      <Textarea id={id} name={field.name} defaultValue={value ?? ''} maxLength={TEXT_MAX_CHARS} disabled={disabled} />
    </div>
  )
}
