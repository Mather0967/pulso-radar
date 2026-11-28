import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useReducedMotion } from 'motion/react'
import { toast } from 'sonner'
import { InView } from '@/components/motion-primitives/in-view'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { usePulso } from '@/data/store'
import { LIMITS, SECTORS, buildRecord } from '@/data/workspace'
import type { EvidenceRecord, RecordKind } from '@/data/types'
import { useAccess } from '@/lib/access'
import { EASE_OUT } from '@/lib/motion'
import { searchEvidence, sourceUrl, validateRecord } from '@pulso-core/evidence.mjs'
import { EvidenceAssistant } from './EvidenceAssistant'
import { nativeFieldClass } from './fields'

const TEXT_FILE_MAX_BYTES = 200_000
const BODY_MAX_CHARS = 12_000

/** Evidencia de la empresa (kind 'evidence') o biblioteca de casos (kind 'case'). Misma lógica que workspace.mjs. */
export function RecordsPanel({ companyId, kind }: { companyId: string; kind: RecordKind }) {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const reduced = useReducedMotion()
  const formRef = useRef<HTMLFormElement>(null)
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)

  const isCase = kind === 'case'
  const today = new Date().toISOString().slice(0, 10)
  const all: EvidenceRecord[] = isCase ? state.evidence.cases : state.evidence.evidence.filter((r) => r.companyId === companyId)
  const visible = searchEvidence(all, query) as EvidenceRecord[]

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canEdit) return
    const form = e.currentTarget
    const data = new FormData(form)
    const values: Record<string, unknown> = Object.fromEntries(data)
    values.reviewed = data.get('reviewed') === 'on'
    if (state.evidence.evidence.length + state.evidence.cases.length >= LIMITS.records) {
      toast.error(`Se alcanzó el límite de ${LIMITS.records} registros.`)
      return
    }
    try {
      const record = buildRecord({ ...values, companyId }, kind, { id: crypto.randomUUID(), now: new Date().toISOString() })
      dispatch({ type: 'record/add', kind, record })
      form.reset()
      toast.success('Registro guardado con original, fuente y fecha.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el registro.')
    }
  }

  // Carga de un .txt/.md: el contenido entra como original; la fuente y el título quedan como sugerencia.
  const onTextFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const form = formRef.current
    if (!file || !form) return
    try {
      if (file.size > TEXT_FILE_MAX_BYTES || !/^.+\.(txt|md)$/i.test(file.name)) throw new Error('Elegí un .txt o .md de hasta 200 KB.')
      const body = await file.text()
      if (body.length > BODY_MAX_CHARS) throw new Error('El texto supera 12.000 caracteres. Dividilo en registros.')
      const set = (name: string, value: string) => {
        const field = form.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null
        if (field) field.value = value
      }
      const current = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | null)?.value ?? ''
      set('body', body)
      set('format', 'archivo de texto')
      if (!current('source')) set('source', file.name)
      if (!current('title')) set('title', file.name)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo leer el archivo.')
    }
  }

  const removeRecord = (record: EvidenceRecord) => {
    if (!canEdit) return
    if (!window.confirm('¿Eliminar el registro? Los informes emitidos conservarán su copia histórica.')) return
    dispatch({ type: 'record/remove', kind, id: record.id })
  }

  return (
    <div className="flex flex-col gap-6">
      {canEdit ? (
        // Plegado cuando ya hay registros: la lista queda arriba y el formulario no ocupa la pantalla.
        <details className="group surface rounded-card p-5" open={all.length === 0}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <span className="flex flex-col gap-1">
              <span className="eyebrow">{isCase ? 'CASO INTERNACIONAL DOCUMENTADO' : 'CAPTURA CON TRAZABILIDAD'}</span>
              <span className="text-headline text-ink">{isCase ? 'Agregar caso comparable' : 'Registrar una observación'}</span>
            </span>
            <span aria-hidden="true" className="text-ink-3 transition-transform group-open:rotate-45">+</span>
          </summary>
          <div className="mt-4 flex flex-col gap-4">
          {!isCase && !companyId && <p className="text-caption text-ink-2">Agregá o seleccioná una empresa para comenzar.</p>}
          <form id="v1-record" ref={formRef} className="flex flex-col gap-4" onSubmit={onSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${kind}-sector`}>Sector piloto</Label>
                <select id={`${kind}-sector`} name="sector" className={nativeFieldClass}>
                  {SECTORS.map((sector) => (
                    <option key={sector}>{sector}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${kind}-title`}>Título</Label>
                <Input id={`${kind}-title`} name="title" maxLength={180} required />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${kind}-type`}>Tipo</Label>
                <select id={`${kind}-type`} name="type" className={nativeFieldClass}>
                  <option value="hipótesis">Hipótesis por validar</option>
                  <option value="hecho">Hecho documentado</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${kind}-date`}>Fecha de la fuente</Label>
                <Input id={`${kind}-date`} type="date" name="date" required defaultValue={today} max={today} />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${kind}-source`}>{isCase ? 'URL de la fuente original' : 'Fuente: URL o referencia de entrevista/archivo'}</Label>
              <Input id={`${kind}-source`} name="source" maxLength={500} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${kind}-format`}>Formato</Label>
              <select id={`${kind}-format`} name="format" className={nativeFieldClass}>
                <option>nota</option>
                <option>formulario</option>
                <option>voz transcripta</option>
                <option>archivo de texto</option>
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${kind}-body`}>Contenido original / transcripción revisada</Label>
              <Textarea id={`${kind}-body`} name="body" maxLength={BODY_MAX_CHARS} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${kind}-text-file`}>Adjuntar texto (.txt / .md, hasta 200 KB)</Label>
              <Input id={`${kind}-text-file`} type="file" accept=".txt,.md,text/plain,text/markdown" onChange={onTextFile} />
            </div>
            {isCase && (
              <div className="flex flex-col gap-2">
                <Label htmlFor={`${kind}-conditions`}>Condiciones, escala y límites del caso</Label>
                <Textarea id={`${kind}-conditions`} name="conditions" maxLength={2000} required />
              </div>
            )}
            <label className="flex items-center gap-3 text-body text-ink">
              <input type="checkbox" name="reviewed" className="size-5 accent-[#FF762E]" />
              Revisado contra la fuente
            </label>
            <p className="text-caption text-ink-2">
              Las transcripciones se pegan como texto. Se conserva el original sin extracción automática. No incluir datos confidenciales sin autorización.
            </p>
            <div className="flex justify-end">
              <Button type="submit">Guardar registro</Button>
            </div>
          </form>
          </div>
        </details>
      ) : (
        <p className="text-caption text-ink-2">Modo solo lectura: no se pueden agregar ni editar registros.</p>
      )}

      <section className="flex flex-col gap-4" aria-label={isCase ? 'Biblioteca de casos' : 'Evidencia de la empresa'}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="v1-search">Buscar</Label>
          <Input id="v1-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Título, fuente, sector o texto" />
        </div>
        <div id="v1-records" className="flex flex-col gap-3">
          {visible.map((record, index) => (
            <InView
              key={record.id}
              once
              variants={{ hidden: { opacity: 0, y: reduced ? 0 : 8 }, visible: { opacity: 1, y: 0 } }}
              transition={reduced ? { duration: 0 } : { duration: 0.24, ease: EASE_OUT, delay: Math.min(index, 7) * 0.04 }}
            >
              {editingId === record.id ? (
                <RecordEditor
                  record={record}
                  kind={kind}
                  onCancel={() => setEditingId(null)}
                  onSaved={() => setEditingId(null)}
                />
              ) : (
                <RecordCard
                  record={record}
                  canEdit={canEdit}
                  onEdit={() => setEditingId(record.id)}
                  onReview={() => dispatch({ type: 'record/review', kind, id: record.id, reviewed: !record.reviewed })}
                  onDelete={() => removeRecord(record)}
                />
              )}
            </InView>
          ))}
          {visible.length === 0 && (
            <p className="empty-state text-body text-ink-2">
              {query
                ? 'No hay evidencia que coincida. Reformulá la búsqueda o registrá el dato faltante.'
                : 'Todavía no hay registros. Agregá fuentes reales para empezar.'}
            </p>
          )}
        </div>
      </section>

      <EvidenceAssistant kind={kind} records={all} />
    </div>
  )
}

function RecordCard({
  record,
  canEdit,
  onEdit,
  onReview,
  onDelete,
}: {
  record: EvidenceRecord
  canEdit: boolean
  onEdit: () => void
  onReview: () => void
  onDelete: () => void
}) {
  const url = sourceUrl(record.source)
  const verified = record.type === 'hecho' && record.reviewed
  return (
    <article className="surface flex flex-col gap-3 rounded-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`rounded-full border px-3 py-1 text-caption ${verified ? 'border-hairline-strong text-ink' : 'border-hairline text-ink-2'}`}>
          {verified ? 'Hecho revisado' : 'Pendiente / hipótesis'}
        </span>
        <time className="text-caption text-ink-2" dateTime={record.date}>
          {record.date}
        </time>
      </div>
      <h3 className="text-headline text-ink">{record.title}</h3>
      <p className="original-text whitespace-pre-wrap text-body text-ink-2">{record.body}</p>
      {record.conditions && (
        <p className="text-body text-ink-2">
          <b className="text-ink">Condiciones:</b> {record.conditions}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-ink-2">
        {url ? (
          <a className="text-primary underline-offset-4 hover:underline" href={url} target="_blank" rel="noopener noreferrer">
            Consultar fuente ↗
          </a>
        ) : (
          <span>{record.source}</span>
        )}
        <span>
          {record.sector} · {record.format}
          {record.originId ? ' · Propuesta de IA sin revisar' : ''}
        </span>
      </div>
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" data-review={record.id} onClick={onReview}>
            {record.reviewed ? 'Marcar pendiente' : 'Marcar revisado'}
          </Button>
          <Button variant="ghost" data-edit-record={record.id} onClick={onEdit}>
            Editar
          </Button>
          <Button variant="ghost" data-delete-record={record.id} onClick={onDelete}>
            Eliminar
          </Button>
        </div>
      )}
    </article>
  )
}

/** Edita título, fuente, fecha, tipo y condiciones. El contenido original no se reescribe. */
function RecordEditor({
  record,
  kind,
  onCancel,
  onSaved,
}: {
  record: EvidenceRecord
  kind: RecordKind
  onCancel: () => void
  onSaved: () => void
}) {
  const { dispatch } = usePulso()
  const [title, setTitle] = useState(record.title)
  const [source, setSource] = useState(record.source)
  const [date, setDate] = useState(record.date)
  const [type, setType] = useState(record.type)
  const [conditions, setConditions] = useState(record.conditions)

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      const fields = validateRecord({ ...record, title, source, date, type, conditions }, kind)
      dispatch({ type: 'record/update', kind, id: record.id, patch: fields as Partial<EvidenceRecord> })
      toast.success('Registro actualizado.')
      onSaved()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el registro.')
    }
  }

  // Al abrir la edición, el formulario se trae a la vista y el foco va al título.
  const editRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    const form = editRef.current
    if (!form) return
    form.scrollIntoView?.({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    form.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true })
  }, [])

  const id = `edit-${record.id}`
  return (
    <form ref={editRef} aria-label={`Editar ${record.title}`} className="surface flex flex-col gap-4 rounded-card p-5" onSubmit={save}>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-title`}>Título</Label>
        <Input id={`${id}-title`} value={title} maxLength={180} required onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-type`}>Tipo</Label>
          <select id={`${id}-type`} className={nativeFieldClass} value={type} onChange={(e) => setType(e.target.value as EvidenceRecord['type'])}>
            <option value="hipótesis">Hipótesis por validar</option>
            <option value="hecho">Hecho documentado</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-date`}>Fecha de la fuente</Label>
          <Input id={`${id}-date`} type="date" value={date} required onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-source`}>Fuente</Label>
        <Input id={`${id}-source`} value={source} maxLength={500} required onChange={(e) => setSource(e.target.value)} />
      </div>
      {kind === 'case' && (
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-conditions`}>Condiciones, escala y límites del caso</Label>
          <Textarea id={`${id}-conditions`} value={conditions} maxLength={2000} required onChange={(e) => setConditions(e.target.value)} />
        </div>
      )}
      <p className="text-caption text-ink-2">El contenido original no se edita. Para corregirlo, cargá un registro nuevo.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">Guardar cambios</Button>
      </div>
    </form>
  )
}
