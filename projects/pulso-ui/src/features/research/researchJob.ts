import { api, ApiError } from '@/lib/api'
import type { Company, ResearchReport } from '@/data/types'
import type { Finance } from '@/features/benchmark/finance'

// Trabajo asíncrono de investigación (src/analysis-client.mjs: start y poll). Mismos tiempos y mismos avisos.

export const POLL_INTERVAL_MS = 3000
export const POLL_WINDOW_MS = 310_000
export const REQUEST_TIMEOUT_MS = 12_000
export const START_TIMEOUT_MS = 15_000

export const PENDING_MESSAGE =
  'La investigación sigue pendiente. Conservamos el informe anterior; volvé a abrir esta vista para consultar el estado.'
export const READY_MESSAGE = 'Informe listo. Revisá identidad y fuentes antes de presentarlo.'
export const CANCELLED_MESSAGE = 'Investigación cancelada. Conservamos el informe anterior.'
export const CANCELLING_MESSAGE = 'Cancelando la investigación…'
export const TIMEOUT_MESSAGE = 'La consulta tardó demasiado. Reintentá.'

export interface JobResponse {
  status: string
  stage?: string
  report?: ResearchReport
  error?: string
}

export interface StartPayload {
  web: boolean
  company: Partial<Pick<Company, 'id' | 'name' | 'sector' | 'city' | 'website' | 'sourceUrl' | 'process' | 'footprint'>>
  inputs: Finance['inputs']
  assumptions: Finance['assumptions']
}

export type PollOutcome =
  | { kind: 'complete'; report: ResearchReport }
  | { kind: 'failed'; error: string }
  | { kind: 'cancelled' }
  | { kind: 'pending' }

/** Copia de los datos que el servidor necesita para investigar (mismas claves que la vista vieja). */
export function startPayload(company: Company, web: boolean, finance: Finance): StartPayload {
  return {
    web,
    company: {
      id: company.id,
      name: company.name,
      sector: company.sector,
      city: company.city,
      website: company.website,
      sourceUrl: company.sourceUrl,
      process: company.process,
      footprint: company.footprint,
    },
    inputs: finance.inputs,
    assumptions: finance.assumptions,
  }
}

export class CancelledError extends Error {
  constructor() {
    super(CANCELLED_MESSAGE)
    this.name = 'CancelledError'
  }
}

/** Señal que aborta con la señal padre o al cumplirse el tiempo. `dispose` libera el temporizador. */
function timedSignal(ms: number, parent?: AbortSignal): { signal: AbortSignal; dispose: () => void } {
  const controller = new AbortController()
  const abort = () => controller.abort()
  const timer = setTimeout(abort, ms)
  if (parent?.aborted) abort()
  parent?.addEventListener('abort', abort)
  return {
    signal: controller.signal,
    dispose: () => {
      clearTimeout(timer)
      parent?.removeEventListener('abort', abort)
    },
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new CancelledError())
    const done = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', onAbort)
      resolve()
    }
    const onAbort = () => {
      clearTimeout(timer)
      reject(new CancelledError())
    }
    const timer = setTimeout(done, ms)
    signal.addEventListener('abort', onAbort, { once: true })
  })
}

/** Crea el trabajo en el servidor y devuelve su id. */
export async function startResearchJob(payload: StartPayload): Promise<string> {
  const t = timedSignal(START_TIMEOUT_MS)
  try {
    const { data } = await api<{ jobId?: string }>('/api/ai/research', {
      method: 'POST',
      body: payload,
      signal: t.signal,
    })
    if (!data?.jobId) throw new Error('No se pudo iniciar.')
    return data.jobId
  } catch (error) {
    throw toReadable(error)
  } finally {
    t.dispose()
  }
}

/**
 * Pide al servidor que cancele el trabajo. Si ya había terminado (409) devuelve su resultado
 * en vez de descartarlo.
 */
export async function cancelResearchJob(jobId: string): Promise<PollOutcome> {
  const path = `/api/ai/research/${encodeURIComponent(jobId)}`
  const t = timedSignal(REQUEST_TIMEOUT_MS)
  try {
    await api(`${path}/cancel`, { method: 'POST', body: {}, signal: t.signal })
    return { kind: 'cancelled' }
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      const job = (await api<JobResponse>(path, { signal: t.signal })).data
      if (job.status === 'complete' && job.report) return { kind: 'complete', report: job.report }
      if (job.status === 'failed') return { kind: 'failed', error: job.error || 'La investigación falló.' }
      return { kind: 'cancelled' }
    }
    if (error instanceof ApiError && error.status === 404) return { kind: 'cancelled' }
    throw toReadable(error)
  } finally {
    t.dispose()
  }
}

/**
 * Consulta el trabajo hasta que termina, falla o se agota la ventana de 310 s.
 * Si `signal` se aborta (cancelación o desmontaje) lanza CancelledError.
 */
export async function pollResearchJob(
  jobId: string,
  signal: AbortSignal,
  onStage?: (stage: string) => void,
): Promise<PollOutcome> {
  const started = Date.now()
  while (Date.now() - started < POLL_WINDOW_MS) {
    if (signal.aborted) throw new CancelledError()
    const t = timedSignal(REQUEST_TIMEOUT_MS, signal)
    let job: JobResponse
    try {
      job = (await api<JobResponse>(`/api/ai/research/${encodeURIComponent(jobId)}`, { signal: t.signal })).data
    } catch (error) {
      if (signal.aborted) throw new CancelledError()
      throw toReadable(error)
    } finally {
      t.dispose()
    }
    if (job.status === 'complete' && job.report) return { kind: 'complete', report: job.report }
    if (job.status === 'cancelled') return { kind: 'cancelled' }
    if (job.status === 'failed') return { kind: 'failed', error: job.error || 'La investigación falló.' }
    onStage?.(job.stage || 'Investigando…')
    await sleep(POLL_INTERVAL_MS, signal)
  }
  return { kind: 'pending' }
}

/** Errores de red (AbortError del temporizador) se muestran con un texto legible. */
function toReadable(error: unknown): Error {
  if (error instanceof Error && error.name === 'AbortError') return new Error(TIMEOUT_MESSAGE)
  return error instanceof Error ? error : new Error('No se pudo completar la operación.')
}
