import { useRef, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { usePulso } from '@/data/store'
import type { Analysis, EvidenceRecord } from '@/data/types'
import { useAccess } from '@/lib/access'
import { alertsFor } from '@pulso-core/evidence.mjs'
import { EMPTY_ANALYSIS } from './fields'

const TEXT_MAX_CHARS = 12_000
const MAX_RECORDS = 40
const REQUEST_TIMEOUT_MS = 65_000

interface Citation {
  recordId: string
  quote: string
}

type Draft = { fields: Record<TextField, string>; caseIds: string[]; citations: Citation[]; sent: EvidenceRecord[] }

const str = (v: unknown) => (typeof v === 'string' ? v : '')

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
  const formRef = useRef<HTMLFormElement>(null)
  const [apiKey, setApiKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)

  const records = state.evidence.evidence.filter((r) => r.companyId === companyId)
  const linkedCases = state.evidence.cases.filter((c) => (analysis.caseIds ?? []).includes(c.id))
  const alerts = alertsFor([...records, ...linkedCases]) as { id: string; title: string; reason: string; date: string }[]
  const reviewedFacts = records.filter((r) => r.reviewed && r.type === 'hecho').length
  const toValidate = records.filter((r) => !r.reviewed || r.type !== 'hecho').length

  const toggleCase = (id: string, checked: boolean) => {
    setCaseIds((current) => (checked ? [...current.filter((x) => x !== id), id] : current.filter((x) => x !== id)))
  }

  const markedCases = state.evidence.cases.filter((c) => caseIds.includes(c.id))
  const sendable = records.length + markedCases.length
  const disabledReason = sendable === 0 ? 'Marcá al menos un caso o cargá evidencia de esta empresa para proponer un análisis.' : null

  const propose = async () => {
    if (disabledReason) return
    if (sendable > MAX_RECORDS) {
      setError(`La consulta admite hasta ${MAX_RECORDS} registros. Desmarcá algunos casos.`)
      return
    }
    const sent = [
      ...records.map((r) => ({ ...r, kind: 'evidence' as const })),
      ...markedCases.map((r) => ({ ...r, kind: 'case' as const })),
    ] as EvidenceRecord[]
    setBusy(true)
    setError(null)
    setDraft(null)
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (apiKey) headers['X-Pulso-Gemini-Key'] = apiKey
      const csrf = window.RIVECT?.csrf
      if (csrf) headers['X-CSRF-Token'] = csrf
      const response = await fetch('/api/ai/evidence', {
        method: 'POST',
        headers,
        credentials: 'same-origin',
        body: JSON.stringify({ mode: 'relate', query: '', records: sent }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      const data = (await response.json().catch(() => ({}))) as { error?: unknown; result?: Record<string, unknown> }
      if (!response.ok) throw new Error(str(data.error) || 'No se pudo consultar a la IA.')
      const r = data.result ?? {}
      const validCases = new Set(state.evidence.cases.map((c) => c.id))
      setDraft({
        fields: {
          problem: str(r.problem),
          similarities: str(r.similarities),
          differences: str(r.differences),
          hypothesis: str(r.hypothesis),
          missing: str(r.missing),
          alternatives: str(r.alternatives),
          next: str(r.next),
        },
        caseIds: (Array.isArray(r.caseIds) ? (r.caseIds as unknown[]).filter((x): x is string => typeof x === 'string') : []).filter((id) => validCases.has(id)),
        citations: Array.isArray(r.citations) ? (r.citations as Citation[]) : [],
        sent,
      })
    } catch (err) {
      setError(
        err instanceof Error && err.name === 'TimeoutError'
          ? 'La consulta demoró demasiado. Tus registros siguen guardados.'
          : err instanceof Error && err.message
            ? err.message
            : 'No se pudo consultar a la IA.',
      )
    } finally {
      setBusy(false)
    }
  }

  // Vuelca el borrador en el formulario sin guardar: el equipo revisa y recién ahí guarda.
  const applyDraft = () => {
    const form = formRef.current
    if (!form || !draft) return
    for (const f of TEXT_FIELDS) (form.elements.namedItem(f.name) as HTMLTextAreaElement).value = draft.fields[f.name]
    const refs = draft.citations
      .map((c) => {
        const r = draft.sent.find((x) => x.id === c.recordId)
        return r ? `[${r.id}] ${r.title} (${r.date}; ${r.source}): «${c.quote}»` : null
      })
      .filter(Boolean)
      .join('\n')
    if (refs) (form.elements.namedItem('problem') as HTMLTextAreaElement).value += `\n\nReferencias propuestas por IA (revisar):\n${refs}`
    setCaseIds(draft.caseIds)
    toast.success('Borrador cargado. Revisá y guardá el análisis.')
    form.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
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

        {canEdit && (
          <div className="flex flex-col gap-3 rounded-control border border-hairline p-4">
            <p className="text-caption text-ink-2">
              Al ejecutar se envían al proveedor de IA los textos de la evidencia de esta empresa y los casos marcados. La IA propone; no guarda nada sola.
            </p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="analysis-ai-key">Clave de Gemini (temporal)</Label>
              <Input
                id="analysis-ai-key"
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Opcional si el servidor ya tiene conexión"
              />
              <p className="text-caption text-ink-2">Vive solo en esta pantalla: no se guarda y se pierde al recargar.</p>
            </div>
            <div className="flex flex-col items-start gap-2">
              <Button type="button" variant="secondary" data-assist="relate" disabled={busy || !!disabledReason} onClick={() => void propose()}>
                Proponer análisis con los casos seleccionados
              </Button>
              {disabledReason && <p className="text-caption text-ink-2">{disabledReason}</p>}
            </div>
            <div aria-live="polite" className="flex flex-col gap-3">
              {busy && <p className="text-body text-ink-2">Consultando al asistente. Nada se guarda…</p>}
              {error && (
                <p role="alert" className="text-body text-destructive">
                  {error}
                </p>
              )}
              {draft && (
                <div className="flex flex-col gap-3">
                  <h4 className="text-headline text-ink">Borrador propuesto · no guardado</h4>
                  {TEXT_FIELDS.map((f) => (
                    <div key={f.name} className="flex flex-col gap-1">
                      <h5 className="text-body font-medium text-ink">{f.label}</h5>
                      <p className="original-text whitespace-pre-wrap text-body text-ink-2">{draft.fields[f.name] || 'Sin propuesta.'}</p>
                    </div>
                  ))}
                  {draft.citations.map((c, i) => {
                    const original = draft.sent.find((r) => r.id === c.recordId)
                    return (
                      <blockquote key={`${c.recordId}-${i}`} className="border-l-2 border-primary pl-3">
                        <p className="text-body text-ink">{c.quote}</p>
                        <footer className="text-caption text-ink-2">
                          {original ? `${original.title} · ${original.date} · ${original.source}` : 'Registro no encontrado'}
                        </footer>
                      </blockquote>
                    )
                  })}
                  <div className="flex justify-end">
                    <Button type="button" variant="secondary" onClick={applyDraft}>
                      Cargar en el formulario para revisar
                    </Button>
                  </div>
                  <p className="text-caption text-ink-2">
                    Después revisá los campos y guardá el análisis. La propuesta no marca ninguna fuente como revisada.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <form id="v1-analysis" ref={formRef} className="flex flex-col gap-4" onSubmit={onSubmit}>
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
