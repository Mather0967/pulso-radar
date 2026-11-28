import { validateLab } from '@pulso-core/lab.mjs'
import type { Lab, LabRow } from '@/data/types'
import { LIMITS } from '@/data/workspace'

const MAX_IMPORT_BYTES = 1_000_000
const NUMERIC_KEYS = ['amount', 'quantity', 'minimum'] as const

/** Descarga un archivo de texto generado en el navegador (mismo criterio que la vieja `download`). */
export function download(name: string, body: string, mime: string) {
  const url = URL.createObjectURL(new Blob([body], { type: mime }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Respaldo JSON del laboratorio (`pulso-lab-datos.json`), igual al de la vieja. */
export function labBackupJSON(lab: Lab): string {
  return JSON.stringify(lab, null, 2)
}

/**
 * Valida un respaldo JSON contra el laboratorio abierto y devuelve sus filas.
 * Mismos criterios y mensajes que `#restore` en src/lab.mjs.
 */
export async function parseLabBackup(file: File | undefined, lab: Lab): Promise<LabRow[]> {
  if (!file || file.size > MAX_IMPORT_BYTES) throw new Error('Elegí un JSON de hasta 1 MB.')
  const data: unknown = JSON.parse(await file.text())
  if (!data || typeof data !== 'object') throw new Error('El respaldo no corresponde a este laboratorio.')
  const { type, rows } = data as { type?: unknown; rows?: unknown }
  if (type !== lab.type || !Array.isArray(rows) || rows.length > LIMITS.labRows) {
    throw new Error('El respaldo no corresponde a este laboratorio.')
  }
  const malformed = rows.some((raw) => {
    if (!raw || typeof raw !== 'object') return true
    const row = raw as Record<string, unknown>
    if (typeof row.id !== 'string' || typeof row.title !== 'string' || row.title.length > 300) return true
    if (Object.values(row).some((v) => typeof v === 'string' && v.length > 3000)) return true
    return NUMERIC_KEYS.some((k) => k in row && (!Number.isFinite(Number(row[k])) || Number(row[k]) < 0))
  })
  if (malformed) throw new Error('El respaldo no corresponde a este laboratorio.')
  const ids = new Set((rows as LabRow[]).map((r) => r.id))
  if (ids.size !== rows.length) throw new Error('Hay identificadores repetidos.')
  validateLab({ ...lab, rows })
  return rows as LabRow[]
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'No se pudo completar la acción.'
}
