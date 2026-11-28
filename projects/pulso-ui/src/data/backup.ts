import { validateBackup } from '@pulso-core/evidence.mjs'
import { validateWorkspace } from '@pulso-core/cloud.mjs'
import type { Company, EvidenceData, Workspace } from './types'
import { normalizeWorkspace } from './workspace'

/** Nombre del respaldo de evidencia (formato V1, igual que la app vieja). */
export const BACKUP_V1_NAME = 'pulso-respaldo-v1.json'
/** Nombre del respaldo completo (format 'pulso-workspace', version 2). */
export const BACKUP_FULL_NAME = 'pulso-respaldo-completo.json'
export const MAX_BACKUP_BYTES = 8_000_000

export type ParsedBackup =
  | { kind: 'v1'; evidence: EvidenceData; companies: Company[] }
  | { kind: 'v2'; workspace: Workspace }

/** Texto del respaldo V1: la evidencia más las empresas, igual que `{...db, companies}` de la app vieja. */
export function evidenceBackupText(ws: Workspace): string {
  return JSON.stringify({ ...ws.evidence, companies: ws.portfolio.companies }, null, 2)
}

/** Texto del respaldo completo: el mismo que escribe el panel de conflicto de la app vieja. */
export function fullBackupText(ws: Workspace): string {
  return JSON.stringify({ format: 'pulso-workspace', version: 2, portfolio: ws.portfolio, evidence: ws.evidence }, null, 2)
}

export function exportBackup(ws: Workspace): Blob {
  return new Blob([evidenceBackupText(ws)], { type: 'application/json' })
}

export function exportCompleteBackup(ws: Workspace): Blob {
  return new Blob([fullBackupText(ws)], { type: 'application/json' })
}

/** Valida un respaldo (V1 o completo) con las mismas reglas del servidor. Lanza Error con mensaje para el usuario. */
export function parseBackup(text: string): ParsedBackup {
  const parsed = JSON.parse(text) as Record<string, unknown>
  if (parsed?.format === 'pulso-workspace' && parsed.version === 2) {
    const portfolio = parsed.portfolio as { companies?: unknown } | undefined
    if (!portfolio || !Array.isArray(portfolio.companies)) throw new Error('Respaldo completo no válido.')
    const checked = validateWorkspace({ portfolio, evidence: parsed.evidence })
    return { kind: 'v2', workspace: normalizeWorkspace(checked) }
  }
  const checked = validateBackup(parsed) as EvidenceData & { companies: Company[] }
  const { companies, ...evidence } = checked
  return { kind: 'v1', evidence: evidence as EvidenceData, companies }
}

/** Lee un archivo de respaldo con el límite de 8 MB de la app vieja. */
export async function readBackupFile(file: File): Promise<ParsedBackup> {
  if (file.size > MAX_BACKUP_BYTES) throw new Error('El respaldo supera 8 MB.')
  return parseBackup(await file.text())
}

export function downloadBlob(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
