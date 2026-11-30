import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { usePulso } from '@/data/store'
import type { Analysis, Pilot, Report } from '@/data/types'
import { useAccess } from '@/lib/access'
import { pilotStatus, reportIsCurrent } from '@pulso-core/evidence.mjs'
import { EMPTY_ANALYSIS, nativeFieldClass } from './fields'
import { versionLabel } from './ReportsPanel'

const TEXT_MAX_CHARS = 12_000

const EMPTY_PILOT: Pilot = { reference: '', before: '', after: '', measurement: '', feedback: '', validated: false }

type PilotStatus = { checks: [string, boolean][]; saved: number | null; closed: boolean }

/** Medición del piloto por empresa y criterios de cierre (misma lógica que la pestaña Piloto de workspace.mjs). */
export function PilotPanel({ companyId, reportId, onSelectReport }: { companyId: string; reportId?: string; onSelectReport?: (id: string) => void }) {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const company = state.portfolio.companies.find((c) => c.id === companyId)
  const pilot: Pilot = state.evidence.pilots[companyId] ?? EMPTY_PILOT
  const [validated, setValidated] = useState(pilot.validated)

  if (!company) return null

  // El informe elegido (por defecto, el más reciente) cuenta como vigente solo si sigue igual al análisis y al piloto guardados.
  const analysis: Analysis = state.evidence.analyses[companyId] ?? (EMPTY_ANALYSIS as Analysis)
  const companyReports = state.evidence.reports.filter((r) => r.companyId === companyId) as Report[]
  const last = companyReports.find((r) => r.id === reportId) ?? companyReports.at(-1)
  const current = last
    ? { ...last, ready: last.ready && reportIsCurrent(last, { company, evidence: state.evidence.evidence, cases: state.evidence.cases, analysis, pilot }) }
    : null
  const status = pilotStatus(pilot, current) as PilotStatus

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canEdit) return
    const data = new FormData(e.currentTarget)
    const next: Pilot = {
      reference: String(data.get('reference') ?? ''),
      before: String(data.get('before') ?? ''),
      after: String(data.get('after') ?? ''),
      measurement: String(data.get('measurement') ?? ''),
      feedback: String(data.get('feedback') ?? ''),
      validated,
    }
    if (next.validated && !next.measurement.trim()) {
      toast.error('Documentá la tarea y el método de medición antes de validarlo.')
      return
    }
    dispatch({ type: 'pilot/save', companyId, pilot: next })
    toast.success('Medición guardada.')
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className="surface flex flex-col gap-4 rounded-card p-5" aria-labelledby="pilot-status-title">
        <div className="flex flex-col gap-1">
          <p className="eyebrow">CRITERIOS DE CIERRE</p>
          <h3 id="pilot-status-title" className="text-headline text-ink">
            {status.closed ? 'Piloto verificado' : 'Piloto pendiente'}
          </h3>
        </div>
        <p className="text-caption text-ink-2">
          El resumen de arriba exige todos los criterios; cada línea muestra si ese criterio ya se cumple.
        </p>
        <div className="flex flex-col gap-2" id="pilot-version">
          <p className="text-body text-ink">{last ? `Evaluando: ${versionLabel(companyReports, last)}` : 'Evaluando: sin informe emitido todavía'}</p>
          {companyReports.length > 1 && onSelectReport && (
            <label className="flex flex-col gap-1 text-caption text-ink-2">
              Cambiar versión evaluada
              <select className={nativeFieldClass} value={last?.id ?? ''} onChange={(e) => onSelectReport(e.target.value)}>
                {[...companyReports].reverse().map((r) => (
                  <option key={r.id} value={r.id}>
                    {versionLabel(companyReports, r)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <ul className="flex flex-col gap-2">
          {status.checks.map(([label, ok]) => (
            <li key={label} className="flex items-start gap-3 text-body text-ink-2">
              <span aria-hidden="true" className={ok ? 'text-primary' : undefined}>
                {ok ? '✓' : '○'}
              </span>
              <span className="sr-only">{ok ? 'Cumplido: ' : 'Pendiente: '}</span>
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-1">
          <p className="text-title text-ink">{status.saved === null ? 'Sin medición' : `${status.saved} min`}</p>
          <p className="text-caption text-ink-2">Diferencia por ciclo de la misma tarea</p>
        </div>
        <p className="text-caption text-ink-2">
          Emití un informe actualizado después de corregir brechas. El cierre no es una predicción comercial.
        </p>
        <div className="flex flex-col gap-1">
          <p className="eyebrow">FUERA DE ALCANCE</p>
          <p className="text-caption text-ink-2">
            Agentes autónomos complejos, monitoreo amplio, predicción, puntuación comercial, propuestas avanzadas y oferta a terceros.
          </p>
        </div>
      </section>

      <section className="surface flex flex-col gap-5 rounded-card p-5" aria-labelledby="pilot-form-title">
        <div className="flex flex-col gap-1">
          <p className="eyebrow">VALIDACIÓN EN UNA OPORTUNIDAD REAL</p>
          <h3 id="pilot-form-title" className="text-headline text-ink">
            Medir antes de cerrar
          </h3>
        </div>

        <form id="v1-pilot" className="flex flex-col gap-4" onSubmit={onSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="pilot-reference">Referencia de oportunidad real / evidencia del piloto</Label>
            <Input id="pilot-reference" name="reference" defaultValue={pilot.reference} maxLength={TEXT_MAX_CHARS} required disabled={!canEdit} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="pilot-before">Tiempo manual antes (min/ciclo)</Label>
              <Input id="pilot-before" name="before" type="number" min="0.01" step="any" defaultValue={pilot.before} required disabled={!canEdit} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="pilot-after">Tiempo con Pulso (min/ciclo)</Label>
              <Input id="pilot-after" name="after" type="number" min="0" step="any" defaultValue={pilot.after} required disabled={!canEdit} />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="pilot-measurement">Tarea, fecha, condiciones y método de medición</Label>
            <Textarea id="pilot-measurement" name="measurement" defaultValue={pilot.measurement} maxLength={TEXT_MAX_CHARS} disabled={!canEdit} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="pilot-feedback">Resultado, límites y brechas del piloto</Label>
            <Textarea id="pilot-feedback" name="feedback" defaultValue={pilot.feedback} maxLength={TEXT_MAX_CHARS} disabled={!canEdit} />
          </div>

          <div className="flex items-center gap-3">
            <Checkbox id="pilot-validated" checked={validated} disabled={!canEdit} onCheckedChange={(checked) => setValidated(checked === true)} />
            <Label htmlFor="pilot-validated" className="text-body font-normal text-ink">
              El equipo verificó las mediciones y el resultado
            </Label>
          </div>

          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit">Guardar medición</Button>
            </div>
          )}
        </form>
        <p className="text-caption text-ink-2">
          Los registros se guardan en tu cuenta cuando la conexión está disponible. Comprobá el estado de guardado antes de cerrar.
        </p>
      </section>
    </div>
  )
}
