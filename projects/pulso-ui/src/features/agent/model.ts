import type { Company } from '@/data/types'
import { ApiError } from '@/lib/api'

/** Forma de /api/ai/status (src/worker.mjs). */
export interface AiStatus {
  configured: boolean
  provider: string | null
  model: string | null
}

/** Respuesta de POST /api/ai/analyze (src/worker.mjs). */
export interface AnalysisResult {
  analysis: string
  provider: string
  model: string
  generatedAt: string
}

export const GEMINI_KEY_MIN_LENGTH = 20

export function isGeminiKeyReady(key: string): boolean {
  return key.length >= GEMINI_KEY_MIN_LENGTH
}

/** Texto de la línea de estado (`ai-status`), igual que la vista vieja. */
export function aiProviderLabel(status: AiStatus): string {
  if (status.provider === 'nvidia') return 'NVIDIA · ' + (status.model || 'DeepSeek')
  if (status.provider === 'groq') return 'Groq · GPT-OSS conectado'
  if (status.provider === 'gemini') return 'Gemini conectado en el servidor'
  return 'OpenAI configurado'
}

export function aiStatusText(status: AiStatus | null, failed: boolean, keyReady: boolean): string {
  if (keyReady) return 'Gemini temporal listo'
  if (failed) return 'Estado no disponible'
  if (!status) return 'Comprobando…'
  return status.configured ? aiProviderLabel(status) : 'Configurar IA'
}

/** Campos del expediente que el análisis necesita (los mismos que enviaba la vista vieja). */
export function analysisPayload(company: Company) {
  return {
    id: company.id,
    name: company.name,
    sector: company.sector,
    city: company.city,
    website: company.website,
    sourceUrl: company.sourceUrl,
    process: company.process,
    footprint: company.footprint ?? {},
  }
}

/**
 * POST /api/ai/analyze. `api()` no admite headers extra, así que la clave de Gemini viaja aquí
 * en `X-Pulso-Gemini-Key`: solo en memoria, nunca en storage. CSRF y same-origin igual que `api()`.
 */
export async function requestAnalysis(company: Company, geminiKey: string): Promise<AnalysisResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const csrf = typeof window !== 'undefined' ? window.RIVECT?.csrf : undefined
  if (csrf) headers['X-CSRF-Token'] = csrf
  if (geminiKey) headers['X-Pulso-Gemini-Key'] = geminiKey

  const res = await fetch('/api/ai/analyze', {
    method: 'POST',
    headers,
    credentials: 'same-origin',
    body: JSON.stringify({ company: analysisPayload(company) }),
  })
  const data: unknown = await res.json().catch(() => null)
  if (!res.ok) {
    const message =
      typeof data === 'object' && data !== null && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : 'No se pudo completar el análisis.'
    throw new ApiError(message, res.status, data)
  }
  return data as AnalysisResult
}
