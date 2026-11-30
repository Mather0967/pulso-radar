import { api } from '@/lib/api'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { safeUrl } from '@pulso-core/core.mjs'
import { usePulso } from '@/data/store'
import type { Company, Footprint } from '@/data/types'
import { useAccess } from '@/lib/access'
import { prefersReducedMotion } from '@/lib/smooth-scroll'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Magnetic } from '@/components/motion-primitives/magnetic'
import { AnimatedNumber } from '@/components/motion-primitives/animated-number'
import { ShimmerSkeleton } from '@/components/unlumen/shimmer-skeleton'
import { evidenceCount, maturity } from '@/features/command/metrics'
import { financeOf } from '@/features/benchmark/finance'
import { downloadText } from './download'
import { footprintSummary } from './footprint'
import {
  CANCELLED_MESSAGE,
  CANCELLING_MESSAGE,
  CancelledError,
  cancelResearchJob,
  PENDING_MESSAGE,
  READY_MESSAGE,
  pollResearchJob,
  startPayload,
  startResearchJob,
} from './researchJob'
import { ReportView, type ReportData } from './ReportView'

const DEFAULT_STATUS =
  'La investigación busca la empresa en internet y arma un informe con fuentes. Los escenarios se recalculan sin consumir IA.'
const NO_AI_STATUS = 'La investigación con IA todavía no está activada en este espacio. Pedile al administrador que la habilite.'
const NO_WEB_STATUS = 'La búsqueda en internet no está disponible por ahora. Podés analizar los datos que aportaste.'

interface AiAvailability {
  configured?: boolean
  provider?: string | null
  webResearchReady?: boolean
}
const RUNNING_STATUS = 'Buscando empresa, redes y casos internacionales. Podés navegar por Pulso mientras termina.'

/** Puntero fino (mouse) y sin movimiento reducido: solo entonces el botón se atrae al cursor. */
function useMagneticAllowed(): boolean {
  const [allowed] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(pointer: fine)').matches && !prefersReducedMotion()
  })
  return allowed
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'No se pudo completar la operación.'
}

/**
 * Huella digital y informe de investigación con IA (vista `research` y pestaña Investigación del expediente).
 * Un solo trabajo activo por empresa: el estado vive en la empresa (`aiJob`), así que sobrevive a cambiar de vista.
 */
export function ResearchPanel({ companyId }: { companyId: string }) {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const magnetic = useMagneticAllowed()
  const company = state.portfolio.companies.find((c) => c.id === companyId) ?? null

  const [notice, setNotice] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  // null = todavía no se sabe (o no se pudo consultar): no se bloquea nada por adelantado.
  const [ai, setAi] = useState<AiAvailability | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    api<AiAvailability>('/api/ai/status', { signal: controller.signal })
      .then(({ data }) => setAi(data))
      .catch(() => {})
    return () => controller.abort()
  }, [])
  const noAi = ai !== null && (!ai.configured || !['nvidia', 'groq'].includes(ai.provider ?? ''))
  const noWeb = noAi || (ai !== null && ai.webResearchReady === false)

  const jobId = company?.aiJob
  const busy = starting || Boolean(jobId)

  // Seguimiento del trabajo: se reanuda si la empresa tiene aiJob y se cancela al desmontar o cambiar de empresa.
  useEffect(() => {
    if (!companyId || !jobId) return
    const controller = new AbortController()
    pollResearchJob(jobId, controller.signal, (stage) => setNotice(stage))
      .then((outcome) => {
        if (outcome.kind === 'complete') {
          dispatch({ type: 'company/report', id: companyId, report: outcome.report })
          setNotice(READY_MESSAGE)
        } else if (outcome.kind === 'cancelled') {
          dispatch({ type: 'company/job', id: companyId, jobId: null })
          setNotice(CANCELLED_MESSAGE)
        } else if (outcome.kind === 'failed') {
          dispatch({ type: 'company/job', id: companyId, jobId: null })
          setNotice(outcome.error)
        } else {
          setNotice(PENDING_MESSAGE)
        }
      })
      .catch((error) => {
        if (error instanceof CancelledError || controller.signal.aborted) return
        dispatch({ type: 'company/job', id: companyId, jobId: null })
        setNotice(message(error))
      })
    return () => controller.abort()
  }, [companyId, jobId, dispatch])

  const footprint = useMemo(() => (company ? footprintSummary(company) : null), [company])

  if (!company) {
    return (
      <div className="surface rounded-card p-5 text-body text-ink-3">
        Agregá una empresa para investigar su presencia pública y preparar escenarios.
      </div>
    )
  }

  const report = company.aiReport as unknown as ReportData | undefined

  function saveFootprint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const field = (name: string) => String(form.get(name) ?? '').trim()
    const footprintValue: Footprint = {
      instagram: field('instagram'),
      facebook: field('facebook'),
      linkedin: field('linkedin'),
      maps: field('maps'),
      notes: field('notes'),
      updatedAt: new Date().toISOString(),
    }
    dispatch({
      type: 'company/footprint',
      id: companyId,
      website: safeUrl(field('website')),
      footprint: footprintValue,
    })
    setNotice('Huella digital guardada con sus fuentes.')
  }

  async function start(web: boolean) {
    if (!company || busy || !canEdit) return
    const id = companyId
    let finance
    try {
      finance = financeOf(company)
    } catch (error) {
      setNotice(message(error))
      return
    }
    setNotice(web ? 'Iniciando búsqueda pública…' : 'Iniciando análisis de datos aportados…')
    setStarting(true)
    try {
      const newJobId = await startResearchJob(startPayload(company, web, finance))
      dispatch({ type: 'company/job', id, jobId: newJobId })
    } catch (error) {
      setNotice(message(error))
    } finally {
      setStarting(false)
    }
  }

  async function cancelTracking() {
    if (!company || !jobId || cancelling) return
    const id = company.id
    setCancelling(true)
    setNotice(CANCELLING_MESSAGE)
    try {
      const outcome = await cancelResearchJob(jobId)
      if (outcome.kind === 'complete') {
        dispatch({ type: 'company/report', id, report: outcome.report })
        setNotice(READY_MESSAGE)
      } else if (outcome.kind === 'failed') {
        dispatch({ type: 'company/job', id, jobId: null })
        setNotice(outcome.error)
      } else {
        dispatch({ type: 'company/job', id, jobId: null })
        setNotice(CANCELLED_MESSAGE)
      }
    } catch (error) {
      setNotice(message(error))
    } finally {
      setCancelling(false)
    }
  }

  function exportReport() {
    if (!company?.aiReport) return
    const finance = safeFinance(company)
    downloadText(
      'pulso-informe-investigacion.json',
      JSON.stringify({ ...company.aiReport, finance, exportedAt: new Date().toISOString() }, null, 2),
      'application/json',
    )
  }

  const investigateLabel = busy ? 'Investigación en curso…' : report ? 'Actualizar investigación web' : 'Investigar empresa en internet'
  const investigateButton = (
    <Button
      id="research-run"
      type="button"
      className="min-h-11"
      disabled={busy || !canEdit || noWeb}
      onClick={() => start(true)}
    >
      {investigateLabel}
    </Button>
  )

  const score = maturity(company)
  const evidence = evidenceCount(company)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="surface rounded-card p-5">
          <p className="eyebrow">ENTRADA DE INVESTIGACIÓN</p>
          <h2 className="mt-1 text-headline font-semibold text-foreground">Empresa objetivo</h2>
          <form id="research-form" className="mt-4 space-y-3" onSubmit={saveFootprint} key={company.id}>
            <label className="grid gap-1.5 text-caption text-ink-3">
              Sitio web
              <Input name="website" type="url" placeholder="https://empresa.com" defaultValue={company.website ?? ''} disabled={!canEdit} id="research-web" />
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="grid gap-1.5 text-caption text-ink-3">
                Instagram
                <Input name="instagram" placeholder="@empresa o URL" defaultValue={company.footprint?.instagram ?? ''} disabled={!canEdit} id="research-instagram" />
              </label>
              <label className="grid gap-1.5 text-caption text-ink-3">
                Facebook
                <Input name="facebook" placeholder="URL pública" defaultValue={company.footprint?.facebook ?? ''} disabled={!canEdit} id="research-facebook" />
              </label>
              <label className="grid gap-1.5 text-caption text-ink-3">
                LinkedIn
                <Input name="linkedin" placeholder="URL pública" defaultValue={company.footprint?.linkedin ?? ''} disabled={!canEdit} id="research-linkedin" />
              </label>
              <label className="grid gap-1.5 text-caption text-ink-3">
                Google Maps
                <Input name="maps" placeholder="URL o ficha" defaultValue={company.footprint?.maps ?? ''} disabled={!canEdit} id="research-maps" />
              </label>
            </div>
            <label className="grid gap-1.5 text-caption text-ink-3">
              Observaciones públicas
              <Textarea
                name="notes"
                placeholder="Canales, reseñas, catálogo, pedidos, agenda, señales visibles…"
                defaultValue={company.footprint?.notes ?? ''}
                disabled={!canEdit}
                id="research-notes"
              />
            </label>
            <Button type="submit" className="min-h-11 w-full" disabled={!canEdit}>
              Construir huella digital
            </Button>
          </form>
        </section>

        <section className="surface rounded-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="eyebrow">EXPEDIENTE DIGITAL</p>
              <h2 id="footprint-title" className="text-headline font-semibold text-foreground">
                {company.name}
              </h2>
            </div>
            <span
              id="footprint-score"
              aria-label={`Puntaje de huella digital: ${score} de 100`}
              className="flex size-14 shrink-0 items-center justify-center rounded-full border border-hairline-strong text-title font-semibold text-foreground"
            >
              <AnimatedNumber value={score} />
            </span>
          </div>
          {company.footprint ? (
            <div id="footprint-result">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="surface rounded-control p-3">
                  <b className="block text-title text-foreground">{footprint?.channels.length} canales</b>
                  <span className="text-caption text-ink-3">Dato aportado</span>
                </div>
                <div className="surface rounded-control p-3">
                  <b className="block text-title text-foreground">{evidence}</b>
                  <span className="text-caption text-ink-3">Referencias registradas</span>
                </div>
                <div className="surface rounded-control p-3">
                  <b className="block text-title text-foreground">{footprint?.gaps.length} vacíos</b>
                  <span className="text-caption text-ink-3">No implica ausencia real</span>
                </div>
              </div>

              <h3 className="mt-5 text-body font-semibold text-foreground">Evidencia aportada</h3>
              <div className="mt-2 space-y-2">
                {footprint?.channels.length ? (
                  footprint.channels.map((channel) => {
                    const href = safeUrl(channel.url)
                    return (
                      <div key={channel.label} className="flex items-center justify-between gap-3 rounded-control border border-hairline p-3">
                        <span className="text-body text-foreground">{channel.label}</span>
                        {href ? (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-4 hover:underline">
                            Abrir fuente
                          </a>
                        ) : (
                          <span className="text-caption text-ink-3">Dato sin URL</span>
                        )}
                      </div>
                    )
                  })
                ) : (
                  <p className="text-caption text-ink-3">Sin enlaces todavía.</p>
                )}
              </div>

              <h3 className="mt-5 text-body font-semibold text-foreground">Hipótesis para validar</h3>
              <p className="mt-1 text-caption text-ink-3">{footprint?.hypothesis}</p>
              {company.footprint.notes && (
                <>
                  <h3 className="mt-5 text-body font-semibold text-foreground">Observaciones</h3>
                  <p className="mt-1 text-caption text-ink-3">{company.footprint.notes}</p>
                </>
              )}
            </div>
          ) : (
            <div id="footprint-result" className="text-body text-ink-3">
              Agregá enlaces y observaciones públicas para construir la primera huella.
            </div>
          )}
        </section>
      </div>

      <section className="surface rounded-card p-5" aria-labelledby="research-report-title">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="eyebrow">INVESTIGACIÓN WEB</p>
            <h2 id="research-report-title" className="text-headline font-semibold text-foreground">
              Informe con fuentes
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {magnetic ? <Magnetic intensity={0.3}>{investigateButton}</Magnetic> : investigateButton}
            <Button type="button" variant="secondary" className="min-h-11" disabled={busy || !canEdit || noAi} onClick={() => start(false)}>
              Analizar datos aportados
            </Button>
            {busy && (
              <Button type="button" variant="ghost" className="min-h-11" disabled={cancelling} onClick={cancelTracking}>
                {cancelling ? 'Cancelando…' : 'Cancelar investigación'}
              </Button>
            )}
            {report && (
              <Button type="button" variant="secondary" className="min-h-11" onClick={exportReport}>
                Descargar informe JSON
              </Button>
            )}
          </div>
        </div>

        <p role="status" className="text-caption text-ink-3">
          {notice ?? (busy ? RUNNING_STATUS : noAi ? NO_AI_STATUS : noWeb ? NO_WEB_STATUS : DEFAULT_STATUS)}
        </p>

        {busy && !report && (
          <div aria-hidden="true" className="mt-4 space-y-3">
            <ShimmerSkeleton className="h-5 w-2/3" />
            <ShimmerSkeleton className="h-4 w-full" />
            <ShimmerSkeleton className="h-4 w-5/6" />
          </div>
        )}

        {report && (
          <div className="mt-5">
            <ReportView report={report} />
          </div>
        )}
      </section>
    </div>
  )
}

/** Escenarios para el JSON exportado; si los datos son inválidos se omiten. */
function safeFinance(company: Company): unknown {
  try {
    return financeOf(company)
  } catch {
    return null
  }
}
