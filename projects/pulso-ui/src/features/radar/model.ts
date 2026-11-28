import type { Company } from '@/data/types'
import { safeUrl } from '@pulso-core/core.mjs'

/** Registro de OpenStreetMap tal como lo devuelve /api/businesses y /api/agent/state. */
export interface Business {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags: {
    name: string
    shop?: string
    website?: string
    'contact:website'?: string
    'addr:city'?: string
    [key: string]: string | undefined
  }
}

/** Captura del radar: cuándo se consultó la fuente y de dónde salió. */
export interface BusinessCapture {
  source?: string
  region?: string
  fetchedAt: string
  elements: Business[]
  cached?: boolean
  warning?: string
}

/** Forma de /api/agent/state (el historial del agente más la última captura). */
export interface AgentState {
  available: boolean
  error?: string
  lastRun?: string | null
  businesses?: BusinessCapture | null
  signals?: unknown
  runs?: AgentRun[]
  mode?: string
  cadence?: string
  scope?: string
  skipped?: boolean
  reason?: string
}

export interface AgentRun {
  at: string
  businessCount: number
  signalCount: number
  newBusinesses?: { id: string; name: string; url: string; shop?: string }[]
  changedBusinesses?: { id: string; name: string; url: string; shop?: string }[]
  newSignals?: { id: string; title: string; url: string }[]
  errors?: { source: string; message: string }[]
}

export const REGION_OPTIONS = [
  { value: 'frontera', label: 'Rivera + Livramento' },
  { value: 'rivera', label: 'Rivera · área central' },
  { value: 'livramento', label: 'Livramento · área central' },
] as const

/** Lista visible por defecto: igual que la vista vieja (máximo 100 filas). */
export const LIST_LIMIT = 100

export function businessKey(b: Business): string {
  return `${b.type}/${b.id}`
}

export function osmUrl(b: Business): string {
  return `https://www.openstreetmap.org/${businessKey(b)}`
}

/** Búsqueda local por nombre o rubro, como en la vista vieja. */
export function filterBusinesses(elements: Business[], query: string): Business[] {
  const q = query.trim().toLowerCase()
  if (!q) return elements
  return elements.filter((b) => [b.tags?.name, b.tags?.shop].join(' ').toLowerCase().includes(q))
}

/** Convierte un registro del radar en una empresa de la cartera (mismos campos que la vista vieja). */
export function toCompany(b: Business, id: string, createdAt: string): Company {
  return {
    id,
    sourceId: `osm:${businessKey(b)}`,
    name: b.tags.name,
    sector: b.tags.shop ?? '',
    city: b.tags['addr:city'] || 'Rivera / Livramento',
    website: safeUrl(b.tags.website || b.tags['contact:website'] || ''),
    process: '',
    sourceUrl: osmUrl(b),
    createdAt,
  }
}

/** Seleccionadas que todavía no están en la cartera (el reducer también omite las repetidas). */
export function newBusinesses(selected: Business[], companies: Company[]): Business[] {
  const known = new Set(companies.map((c) => c.sourceId).filter(Boolean))
  return selected.filter((b) => !known.has(`osm:${businessKey(b)}`))
}

/** AbortSignal con tiempo límite; jsdom antiguo puede no traer AbortSignal.timeout. */
export function timeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms)
  const controller = new AbortController()
  setTimeout(() => controller.abort(), ms)
  return controller.signal
}

export function describeError(error: unknown, fallback = 'No se pudo completar la operación.'): string {
  if (error instanceof Error && error.name === 'TimeoutError') return 'La fuente demoró demasiado; volvé a intentar.'
  if (error instanceof Error && error.message) {
    // Errores de red del navegador o del servidor llegan en inglés: se traducen a algo accionable.
    if (/fetch failed|failed to fetch|networkerror|load failed|network request failed/i.test(error.message))
      return 'sin conexión con la fuente; revisá la red y volvé a intentar'
    return error.message
  }
  return fallback
}
