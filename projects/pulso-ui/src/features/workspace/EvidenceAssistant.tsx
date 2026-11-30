import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePulso } from '@/data/store'
import { LIMITS } from '@/data/workspace'
import type { EvidenceRecord, RecordKind } from '@/data/types'
import { useAccess } from '@/lib/access'
import { useGeminiKey, friendlyAiError } from '@/lib/geminiKey'
import { createAIHypothesis } from '@pulso-core/evidence.mjs'
import { nativeFieldClass } from './fields'

const MAX_RECORDS = 40
const REQUEST_TIMEOUT_MS = 65_000

interface Citation {
  recordId: string
  quote: string
}

interface Suggestion {
  recordId: string
  title: string
  summary: string
  quote: string
}

type Output =
  | { mode: 'query'; answer: string; citations: Citation[]; missing: string[]; records: EvidenceRecord[] }
  | { mode: 'extract'; original: EvidenceRecord; suggestions: Suggestion[]; missing: string[]; records: EvidenceRecord[] }

function list<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/**
 * Asistente con Gemini sobre los registros visibles. La clave vive solo en useState (memoria):
 * nunca va a localStorage ni a sessionStorage. La IA propone; cada sugerencia se guarda como
 * hipótesis separada y el original queda intacto.
 */
export function EvidenceAssistant({ kind, records }: { kind: RecordKind; records: EvidenceRecord[] }) {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const [apiKey, setApiKey] = useGeminiKey()
  const [question, setQuestion] = useState('')
  const [originalId, setOriginalId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [output, setOutput] = useState<Output | null>(null)
  const [accepted, setAccepted] = useState<number[]>([])

  const run = async (mode: 'query' | 'extract') => {
    const source = mode === 'extract' ? records.filter((r) => r.id === originalId) : records
    if (!source.length) return toast.error('Seleccioná un original o agregá evidencia antes de consultar.')
    if (source.length > MAX_RECORDS) return toast.error(`La consulta admite hasta ${MAX_RECORDS} registros. Usá un expediente más acotado.`)
    const trimmedQuestion = question.trim()
    if (mode === 'query' && !trimmedQuestion) return toast.error('Escribí una pregunta.')

    setBusy(true)
    setError(null)
    setOutput(null)
    setAccepted([])
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (apiKey) headers['X-Pulso-Gemini-Key'] = apiKey
      const response = await fetch('/api/ai/evidence', {
        method: 'POST',
        headers,
        body: JSON.stringify({ mode, query: trimmedQuestion, records: source.map((r) => ({ ...r, kind })) }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      const data = (await response.json().catch(() => ({}))) as { error?: unknown; result?: Record<string, unknown> }
      if (!response.ok) throw new Error(text(data.error) || 'No se pudo consultar a Gemini.')
      const result = data.result ?? {}
      if (mode === 'query') {
        setOutput({ mode, answer: text(result.answer), citations: list<Citation>(result.citations), missing: list<string>(result.missing), records: source })
      } else {
        setOutput({ mode, original: source[0], suggestions: list<Suggestion>(result.suggestions), missing: list<string>(result.missing), records: source })
      }
    } catch (err) {
      setError(
        err instanceof Error && err.name === 'TimeoutError'
          ? 'La consulta demoró demasiado. Tus registros siguen guardados.'
          : err instanceof Error
            ? friendlyAiError(err.message)
            : 'No se pudo consultar a Gemini.',
      )
    } finally {
      setBusy(false)
    }
  }

  const accept = (index: number, suggestion: Suggestion) => {
    if (!canEdit || output?.mode !== 'extract') return
    const { original } = output
    const pool = kind === 'case' ? state.evidence.cases : state.evidence.evidence
    const current = pool.find((r) => r.id === original.id)
    if (!current || current.body !== original.body) return toast.error('El original cambió; volvé a consultar.')
    if (state.evidence.evidence.length + state.evidence.cases.length >= LIMITS.records) {
      return toast.error(`Se alcanzó el límite de ${LIMITS.records} registros.`)
    }
    try {
      const record = createAIHypothesis({ ...original, kind }, suggestion) as EvidenceRecord
      dispatch({ type: 'record/add', kind, record })
      setAccepted((prev) => [...prev, index])
      toast.success('La sugerencia quedó sin revisar.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo guardar la sugerencia.')
    }
  }

  return (
    // Plegado por defecto: la IA es opcional y no debe empujar la evidencia fuera de la pantalla.
    <details className="group surface rounded-card p-5" aria-labelledby="assistant-title">
      <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <span className="flex flex-col gap-1">
          <span className="eyebrow">IA / ASISTENCIA CON FUENTES</span>
          <span id="assistant-title" className="text-headline text-ink">
            {kind === 'case' ? 'Consultar la biblioteca de casos' : 'Consultar el conocimiento guardado'}
          </span>
        </span>
        <span className="flex items-center gap-3">
          <span className="rounded-full border border-hairline px-3 py-1 text-caption text-ink-2">Revisión humana</span>
          <span aria-hidden="true" className="text-ink-3 transition-transform group-open:rotate-45">+</span>
        </span>
      </summary>
      <div className="mt-4 flex flex-col gap-4">
      <p className="text-caption text-ink-2">
        Al ejecutar se envían al proveedor de IA activo los textos de este expediente. La IA propone; las fuentes originales se conservan.
      </p>

      <div className="flex flex-col gap-2">
        <Label htmlFor="assistant-key">Clave de Gemini (temporal)</Label>
        <Input
          id="assistant-key"
          type="password"
          autoComplete="off"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Opcional si el servidor ya tiene conexión"
        />
        <p className="text-caption text-ink-2">Vive solo en esta pestaña del navegador y la usan también el análisis y Asistente IA. No se guarda y se pierde al recargar.</p>
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(e: FormEvent<HTMLFormElement>) => {
          e.preventDefault()
          void run('query')
        }}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="assistant-question">Pregunta sobre estos registros</Label>
          <Input
            id="assistant-question"
            data-ai-question
            maxLength={500}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="¿Qué sabemos sobre la coordinación de agendas?"
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" variant="secondary" disabled={busy}>
            Consultar con IA
          </Button>
        </div>
      </form>

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="assistant-original">Original para extraer campos</Label>
          <select id="assistant-original" data-ai-original className={nativeFieldClass} value={originalId} onChange={(e) => setOriginalId(e.target.value)}>
            <option value="">Seleccionar un registro</option>
            {records.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end">
          <Button type="button" variant="secondary" disabled={busy} onClick={() => void run('extract')}>
            Proponer campos del original
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4" aria-live="polite">
        {busy && <p className="text-body text-ink-2">Consultando al asistente. El original permanece sin cambios…</p>}
        {error && (
          <p role="alert" className="text-body text-destructive">
            {error}
          </p>
        )}
        {output?.mode === 'query' && (
          <div className="flex flex-col gap-3">
            <h4 className="text-headline text-ink">Respuesta asistida, no verificada</h4>
            <p className="original-text whitespace-pre-wrap text-body text-ink-2">{output.answer}</p>
            <Citations citations={output.citations} records={output.records} />
            <Missing items={output.missing} />
          </div>
        )}
        {output?.mode === 'extract' && (
          <div className="flex flex-col gap-3">
            <h4 className="text-headline text-ink">Campos propuestos · pendientes de revisión</h4>
            {output.suggestions.length === 0 && <p className="text-body text-ink-2">No se encontraron campos sustentados en el original.</p>}
            {output.suggestions.map((suggestion, index) => {
              const isAccepted = accepted.includes(index)
              return (
                <article key={`${suggestion.recordId}-${index}`} className="surface flex flex-col gap-2 rounded-card p-4">
                  <h5 className="text-body font-medium text-ink">{suggestion.title}</h5>
                  <p className="original-text whitespace-pre-wrap text-body text-ink-2">{suggestion.summary}</p>
                  <Citations citations={[{ recordId: suggestion.recordId, quote: suggestion.quote }]} records={output.records} />
                  <div className="flex justify-end">
                    <Button variant="secondary" disabled={!canEdit || isAccepted} onClick={() => accept(index, suggestion)}>
                      {isAccepted ? 'Hipótesis guardada; original conservado' : 'Guardar como hipótesis separada'}
                    </Button>
                  </div>
                </article>
              )
            })}
            <Missing items={output.missing} />
            {output.suggestions.length > 0 && !canEdit && (
              <p className="text-caption text-ink-2">Modo solo lectura: las sugerencias no se pueden guardar.</p>
            )}
          </div>
        )}
      </div>
      </div>
    </details>
  )
}

function Citations({ citations, records }: { citations: Citation[]; records: EvidenceRecord[] }) {
  if (!citations.length) return null
  return (
    <div className="flex flex-col gap-2">
      {citations.map((c, i) => {
        const original = records.find((r) => r.id === c.recordId)
        return (
          <blockquote key={`${c.recordId}-${i}`} className="border-l-2 border-primary pl-3">
            <p className="text-body text-ink">{c.quote}</p>
            <footer className="text-caption text-ink-2">
              {original ? `${original.title} · ${original.date} · ${original.source}` : 'Registro no encontrado'}
            </footer>
          </blockquote>
        )
      })}
    </div>
  )
}

function Missing({ items }: { items: string[] }) {
  if (!items.length) return null
  return (
    <div className="flex flex-col gap-1">
      <h5 className="text-body font-medium text-ink">Información faltante</h5>
      <ul className="list-disc pl-5 text-caption text-ink-2">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
