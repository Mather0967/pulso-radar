import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { usePulso } from '@/data/store'
import { LIMITS } from '@/data/workspace'
import type { Analysis, Company, EvidenceRecord, Report } from '@/data/types'
import { useAccess } from '@/lib/access'
import { makeReport } from '@pulso-core/evidence.mjs'
import { EMPTY_ANALYSIS, nativeFieldClass } from './fields'
import { downloadFile, reportToHtml } from './reportHtml'

/** «Versión N · fecha corta · estado»; N según el orden de emisión dentro de la empresa. */
export function versionLabel(reports: Report[], r: Report): string {
  const n = reports.findIndex((x) => x.id === r.id) + 1
  const date = new Date(r.createdAt).toLocaleDateString('es-UY', { day: '2-digit', month: '2-digit', year: 'numeric' })
  return `Versión ${n} · ${date} · ${r.ready ? 'Preparado' : 'Borrador'}`
}

/** Informes con versiones: cada emisión guarda copia de evidencia, casos y análisis (makeReport). */
export function ReportsPanel({ company, reportId, onSelectReport }: { company: Company; reportId?: string; onSelectReport?: (id: string) => void }) {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const [localId, setLocalId] = useState<string | null>(null)
  const selectedId = reportId ?? localId
  const setSelectedId = (id: string) => {
    setLocalId(id)
    onSelectReport?.(id)
  }
  const reports = state.evidence.reports.filter((r) => r.companyId === company.id)
  const selected: Report | null = reports.find((r) => r.id === selectedId) ?? reports[reports.length - 1] ?? null

  const emit = () => {
    if (!canEdit) return
    if (state.evidence.reports.length >= LIMITS.reports) return toast.error(`Se alcanzó el límite de ${LIMITS.reports} informes.`)
    const report = makeReport({
      company,
      evidence: state.evidence.evidence,
      cases: state.evidence.cases,
      analysis: state.evidence.analyses[company.id] ?? (EMPTY_ANALYSIS as Analysis),
      pilot: state.evidence.pilots[company.id] ?? null,
    }) as Report
    dispatch({ type: 'report/emit', report })
    setSelectedId(report.id)
    toast.success(report.ready ? 'Informe emitido. Validá el resultado en el piloto.' : 'Borrador emitido con faltantes visibles.')
  }

  return (
    <section className="surface flex flex-col gap-5 rounded-card p-5" aria-labelledby="reports-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="eyebrow">PREPARACIÓN DE REUNIÓN</p>
          <h3 id="reports-title" className="text-headline text-ink">
            Informe de oportunidad
          </h3>
          <p className="text-caption text-ink-2">Cada versión conserva una copia de la evidencia y el análisis al emitirla.</p>
        </div>
        {canEdit && (
          <Button id="v1-report-create" onClick={emit}>
            Emitir nueva versión
          </Button>
        )}
      </div>

      {selected ? (
        <>
          {reports.length > 1 && (
            <label className="flex flex-col gap-2 text-body text-ink">
              Versión del informe
              <select
                className={nativeFieldClass}
                value={selected.id}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {[...reports].reverse().map((r) => (
                  <option key={r.id} value={r.id}>
                    {versionLabel(reports, r)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <ReportPreview report={selected} />
          <div className="flex justify-end">
            <Button
              variant="secondary"
              id="v1-report-download"
              onClick={() => downloadFile('pulso-informe.html', reportToHtml(selected), 'text/html')}
            >
              Descargar informe HTML
            </Button>
          </div>
        </>
      ) : (
        <p className="text-body text-ink-2">Guardá evidencia y análisis; después emití el primer informe.</p>
      )}
    </section>
  )
}

function ReportPreview({ report }: { report: Report }) {
  return (
    <article className="flex flex-col gap-4">
      <p className="text-caption text-ink-2">
        {new Date(report.createdAt).toLocaleString('es-UY')} · {report.ready ? 'Preparado para revisión en reunión' : 'Borrador · evidencia incompleta'}
      </p>
      {report.missing.length > 0 && (
        <div className="rounded-control border-l-2 border-primary p-3">
          <h4 className="text-body font-medium text-ink">Faltantes y límites</h4>
          <ul className="list-disc pl-5 text-caption text-ink-2">
            {report.missing.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      <ReportSection title="Problema" body={report.analysis.problem || 'No documentado.'} />
      <RecordList title="Evidencia local revisada" records={report.facts} empty="Sin hechos locales revisados." />
      <RecordList title="Hipótesis y registros pendientes" records={report.hypotheses} empty="Sin registros adicionales." />
      <RecordList title="Casos internacionales" records={report.cases} empty="Sin casos vinculados." />
      <ReportSection title="Similitudes" body={report.analysis.similarities || 'Pendiente de documentar.'} />
      <ReportSection title="Diferencias y límites" body={report.analysis.differences || 'Pendiente de documentar.'} />
      <ReportSection title="Hipótesis de mejora" body={report.analysis.hypothesis || 'Pendiente de documentar.'} />
      <ReportSection title="Alternativas" body={report.analysis.alternatives || 'Pendiente de documentar.'} />
      <ReportSection title="Preguntas y datos faltantes" body={report.analysis.missing || 'Pendiente de documentar.'} />
      <ReportSection title="Siguiente acción" body={report.analysis.next || 'Pendiente de documentar.'} />
    </article>
  )
}

function ReportSection({ title, body }: { title: string; body: string }) {
  return (
    <section className="flex flex-col gap-1">
      <h4 className="text-body font-medium text-ink">{title}</h4>
      <p className="whitespace-pre-wrap text-body text-ink-2">{body}</p>
    </section>
  )
}

function RecordList({ title, records, empty }: { title: string; records: EvidenceRecord[]; empty: string }) {
  return (
    <section className="flex flex-col gap-2">
      <h4 className="text-body font-medium text-ink">{title}</h4>
      {records.length ? (
        records.map((r) => (
          <div key={r.id} className="rounded-control border border-hairline p-3">
            <p className="text-body font-medium text-ink">{r.title}</p>
            <p className="whitespace-pre-wrap text-caption text-ink-2">{r.body}</p>
            <p className="text-caption text-ink-2">
              {r.date} · {r.type} · {r.reviewed ? 'Revisado' : 'Pendiente'} · {r.source}
            </p>
          </div>
        ))
      ) : (
        <p className="text-caption text-ink-2">{empty}</p>
      )}
    </section>
  )
}
