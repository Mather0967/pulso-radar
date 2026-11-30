import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { toast } from 'sonner'
import { labCSV, labDocument, sampleRows, validateLab } from '@pulso-core/lab.mjs'
import { useRoute } from '@/app/routes'
import { SHELL_ACTION_EVENT, type ShellActionDetail } from '@/app/views'
import { usePulso } from '@/data/store'
import { LAB_TYPES, LIMITS } from '@/data/workspace'
import type { Lab, LabRow, LabType } from '@/data/types'
import { useAccess } from '@/lib/access'
import { AnimatedGroup } from '@/components/motion-primitives/animated-group'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { CompanyBar } from '@/features/companies/CompanyBar'
import { LabFrame } from './LabFrame'
import { download, labBackupJSON, messageOf, parseLabBackup } from './labFiles'

const LAB_OPTIONS = Object.entries(LAB_TYPES) as Array<[LabType, string]>

/** Laboratorios interactivos (Demo Lab): alta, lista, iframe sandboxed y exportación. */
export default function LabsView() {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const { companyId } = useRoute()
  const allLabs = state.portfolio.labs
  const labs = companyId ? allLabs.filter((l) => l.companyId === companyId) : allLabs
  const companyName = (id: string) => state.portfolio.companies.find((c) => c.id === id)?.name ?? 'Sin empresa'
  const company = state.portfolio.companies.find((c) => c.id === companyId)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [token, setToken] = useState(() => crypto.randomUUID())
  const [type, setType] = useState<LabType>('booking')
  const [sample, setSample] = useState(false)
  const [fullOpen, setFullOpen] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const importRef = useRef<HTMLInputElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const fullRef = useRef<HTMLIFrameElement>(null)

  // Laboratorio abierto: el elegido, o el de la empresa activa, o el primero.
  const lab: Lab | null =
    labs.find((l) => l.id === selectedId) ?? labs[0] ?? null

  const selectLab = (id: string) => {
    setSelectedId(id)
    setToken(crypto.randomUUID()) // token nuevo por apertura: un iframe viejo no puede escribir
  }

  // Filas que llegan desde el iframe: mismo protocolo que la vieja (`pulso:lab`, id, token, origen).
  useEffect(() => {
    if (!lab) return
    const onMessage = (e: MessageEvent) => {
      const frames = [frameRef.current, fullRef.current]
      if (!frames.some((f) => f?.contentWindow && f.contentWindow === e.source)) return
      const data = e.data as { type?: unknown; id?: unknown; token?: unknown; rows?: unknown } | null
      if (data?.type !== 'pulso:lab' || data.token !== token || data.id !== lab.id) return
      if (!canEdit) return
      try {
        validateLab({ ...lab, rows: data.rows })
        dispatch({ type: 'lab/rows', labId: lab.id, rows: data.rows as LabRow[], at: new Date().toISOString() })
        toast.success('Laboratorio guardado.')
      } catch (error) {
        toast.error(messageOf(error))
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [lab, token, dispatch, canEdit])

  // Acción primaria del encabezado «Demo Lab»: enfoca el nombre del laboratorio nuevo.
  useEffect(() => {
    const onAction = (e: Event) => {
      const detail = (e as CustomEvent<ShellActionDetail>).detail
      if (detail?.action !== 'create-lab') return
      nameRef.current?.focus()
      nameRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    }
    window.addEventListener(SHELL_ACTION_EVENT, onAction)
    return () => window.removeEventListener(SHELL_ACTION_EVENT, onAction)
  }, [])

  const onCreate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canEdit) return
    if (allLabs.length >= LIMITS.labs) return toast(`Límite de ${LIMITS.labs} laboratorios. Exportá antes de archivar.`)
    const form = new FormData(e.currentTarget)
    const title = String(form.get('title') ?? '').trim()
    if (!title) return
    const next: Lab = {
      id: crypto.randomUUID(),
      companyId: companyId ?? '',
      title,
      goal: String(form.get('goal') ?? '').trim(),
      type,
      sample,
      rows: sample ? sampleRows(type) : [],
      createdAt: new Date().toISOString(),
    }
    try {
      validateLab(next)
    } catch (error) {
      return toast.error(messageOf(error))
    }
    dispatch({ type: 'lab/add', lab: next })
    selectLab(next.id)
    toast('Laboratorio creado. Los cambios se guardan automáticamente.')
  }

  const onDelete = () => {
    if (!lab || !canEdit) return
    if (!window.confirm('¿Eliminar este laboratorio y sus registros? Descargá un respaldo antes si querés conservarlos.')) return
    dispatch({ type: 'lab/remove', id: lab.id })
    setSelectedId(null)
    setFullOpen(false)
  }

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    input.value = ''
    if (!lab) return
    try {
      const rows = await parseLabBackup(file, lab)
      if (!window.confirm('¿Reemplazar los registros por este respaldo?')) return
      dispatch({ type: 'lab/rows', labId: lab.id, rows, at: new Date().toISOString() })
      setToken(crypto.randomUUID()) // el iframe se regenera con las filas importadas
    } catch (error) {
      toast.error(messageOf(error))
    }
  }

  const exportFile = (action: () => void) => {
    try {
      action()
    } catch (error) {
      toast.error(messageOf(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <p className="eyebrow">DEMO LAB / INTERACTIVO</p>
          <h2 className="text-title mt-1 text-foreground">Del problema al flujo que podés probar.</h2>
          <p className="text-body mt-2 text-ink-2">
            Creá un laboratorio de trabajo o una prueba con datos de ejemplo. Cada control tiene una acción real.
          </p>
        </div>
        <span className="text-caption rounded-full border border-hairline px-3 py-1 text-ink-2">
          Datos aislados · Exportable
        </span>
      </div>

      <CompanyBar view="labs" companyId={companyId} allowAll />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <aside className="flex min-w-0 flex-col gap-6">
          <section className="surface rounded-card min-w-0 p-5">
            <form id="lab-create" key={companyId ?? 'sin-empresa'} className="grid gap-4" onSubmit={onCreate}>
              <div className="grid gap-2">
                <Label htmlFor="lab-name">Nombre</Label>
                <Input
                  id="lab-name"
                  ref={nameRef}
                  name="title"
                  required
                  maxLength={150}
                  defaultValue={company?.name ?? ''}
                  disabled={!canEdit}
                  placeholder="Ej.: Agenda del estudio"
                  className="min-h-11"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lab-type">Flujo</Label>
                <select
                  id="lab-type"
                  name="type"
                  value={type}
                  onChange={(e) => setType(e.target.value as LabType)}
                  disabled={!canEdit}
                  className="min-h-11 w-full rounded-control border border-hairline-strong bg-surface-1 px-3 text-body text-ink focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                >
                  {LAB_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="lab-goal">Objetivo</Label>
                <Textarea
                  id="lab-goal"
                  name="goal"
                  maxLength={1000}
                  disabled={!canEdit}
                  placeholder="Qué proceso querés validar"
                />
              </div>
              <label className="text-body flex min-h-11 items-center gap-3 text-ink-2">
                <Checkbox
                  checked={sample}
                  onCheckedChange={(v) => setSample(v === true)}
                  disabled={!canEdit}
                  aria-label="Empezar con datos de ejemplo"
                />
                Empezar con datos de ejemplo
              </label>
              <Button type="submit" disabled={!canEdit} className="primary min-h-11">
                Crear laboratorio
              </Button>
            </form>
          </section>

          <section className="surface rounded-card p-5">
            <h3 className="eyebrow">TUS LABORATORIOS</h3>
            {labs.length === 0 ? (
              <p className="text-caption mt-3 text-ink-2">Todavía no hay laboratorios.</p>
            ) : (
              <AnimatedGroup preset="blur-slide" className="mt-3 grid gap-2">
                {labs.map((l) => {
                  const active = l.id === lab?.id
                  return (
                    <button
                      key={l.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectLab(l.id)}
                      className={`rounded-control min-h-11 min-w-0 border px-3 py-2 text-left ${
                        active ? 'border-primary bg-surface-2' : 'border-hairline bg-transparent hover:bg-surface-2'
                      }`}
                    >
                      <b className="text-body block break-words text-foreground">{l.title}</b>
                      <small className="text-caption block break-words text-ink-2">
                        {LAB_TYPES[l.type]} · {l.rows.length} registros
                      </small>
                      <small className="text-caption block break-words text-ink-3">
                        {companyName(l.companyId)}
                      </small>
                    </button>
                  )
                })}
              </AnimatedGroup>
            )}
          </section>
        </aside>

        <section className="surface rounded-card min-w-0 p-5">
          {lab ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="eyebrow">{LAB_TYPES[lab.type]}</p>
                  <h2 className="text-title mt-1 break-words text-foreground">{lab.title}</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => exportFile(() => download('pulso-laboratorio.html', labDocument(lab), 'text/html'))}>
                    Descargar app HTML
                  </Button>
                  <Button variant="outline" onClick={() => exportFile(() => download('pulso-laboratorio.csv', labCSV(lab), 'text/csv;charset=utf-8'))}>
                    Exportar CSV
                  </Button>
                  <Button variant="outline" onClick={() => exportFile(() => download('pulso-lab-datos.json', labBackupJSON(lab), 'application/json'))}>
                    Exportar JSON
                  </Button>
                  <Button variant="outline" onClick={() => setFullOpen(true)}>
                    Ampliar
                  </Button>
                  {canEdit && (
                    <>
                      <Button variant="outline" onClick={() => importRef.current?.click()}>
                        Importar respaldo JSON
                      </Button>
                      <input
                        ref={importRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        aria-label="Importar respaldo JSON"
                        onChange={onImport}
                      />
                      <Button variant="ghost" onClick={onDelete}>
                        Eliminar lab
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <LabFrame
                key={`${lab.id}:${token}`}
                ref={frameRef}
                lab={lab}
                token={token}
                id="lab-frame"
                title="Laboratorio operativo"
                className="mt-4 h-[560px] w-full rounded-control border border-hairline bg-white"
              />
              <Dialog open={fullOpen} onOpenChange={setFullOpen}>
                <DialogContent id="demo-dialog" className="max-w-[min(96vw,1100px)]">
                  <DialogTitle className="text-headline break-words text-foreground">{lab.title}</DialogTitle>
                  {fullOpen && (
                    <LabFrame
                      key={`full:${lab.id}:${token}`}
                      ref={fullRef}
                      lab={lab}
                      token={token}
                      id="lab-full-frame"
                      title="Laboratorio ampliado"
                      className="h-[70vh] w-full border-0"
                    />
                  )}
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <EmptyState
              title="Elegí el problema. Probá la solución."
              description="Agenda, pedidos, inventario, tareas y base de consultas. Sin clientes ficticios precargados por defecto."
            />
          )}
        </section>
      </div>
    </div>
  )
}
