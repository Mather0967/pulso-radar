import { api } from '@/lib/api'
import type { SyncState, Workspace } from './types'
import { emptyWorkspace, hasData, normalizeWorkspace } from './workspace'

/** Mismas claves de navegador que la app vieja. */
export const KEYS = { portfolio: 'pulso-intelligence', evidence: 'pulso-evidence-v1' } as const
/** Debounce de cambios y reintento tras error: los mismos intervalos de src/sync.mjs. */
export const CHANGE_DEBOUNCE_MS = 1800
export const RETRY_MS = 8000
const REQUEST_TIMEOUT_MS = 15000

interface RemoteGet {
  exists: boolean
  revision: string | null
  data: Workspace | null
  updatedAt: string | null
}
interface RemoteSave {
  saved: true
  revision: string
  updatedAt?: string
}

export interface SyncHooks {
  onState(state: SyncState): void
  /** Reemplaza el estado de React con lo que vino del servidor. */
  onWorkspace(ws: Workspace): void
  confirm(message: string): boolean
}

/** Estado de sólo lectura (window.RIVECT.access === 'viewer'): no se sube nada. */
export function isViewer(): boolean {
  try {
    return window.RIVECT?.access === 'viewer'
  } catch {
    return false
  }
}

/** Lee las claves de navegador. Un dato dañado se copia a 'pulso-recuperacion-<clave>' y cuenta como vacío. */
export function readLocalWorkspace(): { workspace: Workspace; broken: boolean } {
  const base = emptyWorkspace()
  let broken = false
  const read = (key: string, fallback: unknown) => {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(key)
    } catch {
      return fallback
    }
    if (raw === null) return fallback
    try {
      return JSON.parse(raw) ?? fallback
    } catch {
      broken = true
      try {
        localStorage.setItem('pulso-recuperacion-' + key, raw)
      } catch {
        // sin espacio: el dato dañado queda en la clave original
      }
      return fallback
    }
  }
  const portfolio = read(KEYS.portfolio, base.portfolio)
  const evidence = read(KEYS.evidence, base.evidence)
  return { workspace: normalizeWorkspace({ portfolio, evidence } as Workspace), broken }
}

/** Escribe las dos claves y dispara 'pulso:changed'. Devuelve false si el navegador no admite el guardado. */
export function writeLocalWorkspace(ws: Workspace): boolean {
  try {
    localStorage.setItem(KEYS.portfolio, JSON.stringify(ws.portfolio))
    localStorage.setItem(KEYS.evidence, JSON.stringify(ws.evidence))
  } catch {
    return false
  }
  document.dispatchEvent(new Event('pulso:changed'))
  return true
}

/** Serialización con claves ordenadas: compara contenido, no orden de claves. */
export function stable(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]]))
      : v,
  )
}

function timeoutInit(): { signal?: AbortSignal } {
  const timeout = typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout : undefined
  return timeout ? { signal: timeout(REQUEST_TIMEOUT_MS) } : {}
}

function statusOf(e: unknown): number | null {
  const status = (e as { status?: unknown })?.status
  return typeof status === 'number' ? status : null
}

function messageOf(e: unknown, fallback: string): string {
  const data = (e as { data?: { error?: unknown } })?.data
  if (typeof data?.error === 'string') return data.error
  return e instanceof Error && e.message ? e.message : fallback
}

const CONFLICT_MESSAGE = 'Otro dispositivo guardó cambios. Revisá las dos versiones antes de reemplazar una.'
const PULL_CONFIRM = '¿Cargar la copia del servidor? Los cambios locales sin guardar se reemplazarán. Podés descargar un respaldo primero.'
const RETRY_CONFIRM = '¿Guardar esta copia local sobre la versión del servidor? Descargá antes el respaldo si querés conservar ambas.'

/**
 * Motor de sincronización con /api/workspace. Replica src/sync.mjs:
 * - PUT con `revision` en el cuerpo; el servidor responde 409 en conflicto (no usa If-Match).
 * - Un 409 pausa el guardado y deja sync.status 'conflict' con local y remoto; nunca sobrescribe.
 * - Primer guardado: si el servidor está vacío y el navegador tiene datos, los sube.
 */
export class SyncEngine {
  private current: Workspace
  private known: string | null = null // última versión confirmada por el servidor
  private revision: string | null = null
  private ready = false
  private paused = false
  private busy = false
  private pending = false
  private disposed = false
  private timer: ReturnType<typeof setTimeout> | undefined
  private broken: boolean
  private state: SyncState = { status: 'idle' }

  constructor(private hooks: SyncHooks) {
    const local = readLocalWorkspace()
    this.current = local.workspace
    this.broken = local.broken
  }

  /** Último estado local conocido. */
  snapshot(): Workspace {
    return this.current
  }

  hasPending(): boolean {
    return this.pending
  }

  dispose(): void {
    this.disposed = true
    clearTimeout(this.timer)
  }

  private emit(state: SyncState): void {
    if (this.disposed) return
    this.state = state
    this.hooks.onState(state)
  }

  private schedule(ms: number): void {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.push(), ms)
  }

  private applyRemote(ws: Workspace): void {
    this.current = ws
    this.known = stable(ws)
    this.pending = false
    writeLocalWorkspace(ws)
    if (!this.disposed) this.hooks.onWorkspace(ws)
  }

  private async fetchRemote(): Promise<Workspace | undefined> {
    try {
      const r = await api<RemoteGet>('/api/workspace', timeoutInit())
      return r.data.exists && r.data.data ? normalizeWorkspace(r.data.data) : undefined
    } catch {
      return undefined
    }
  }

  /** Carga inicial: decide entre servidor y navegador (regla de src/sync.mjs). */
  async start(): Promise<void> {
    if (this.disposed) return
    let r
    try {
      r = await api<RemoteGet>('/api/workspace', timeoutInit())
    } catch (e) {
      this.ready = false
      this.emit({ status: 'offline', message: messageOf(e, 'No se pudo conectar con Pulso. Trabajás con la copia local.') })
      return
    }
    const d = r.data
    this.revision = d.revision ?? null
    const local = this.current
    this.ready = true

    if (d.exists && d.data) {
      const remote = normalizeWorkspace(d.data)
      if (!hasData(local)) {
        this.applyRemote(remote)
        this.emit({ status: 'saved', savedAt: d.updatedAt ?? undefined })
      } else if (stable(local) === stable(remote)) {
        this.known = stable(local)
        this.emit({ status: 'saved', savedAt: d.updatedAt ?? undefined })
      } else {
        this.paused = true
        this.emit({
          status: 'conflict',
          message: 'Hay una copia local y otra en Pulso. Descargá el respaldo local y elegí cargar el servidor o conservar la copia local.',
          local,
          remote,
        })
      }
    } else if (hasData(local)) {
      // Primer guardado: sube los datos del navegador al espacio vacío.
      this.pending = true
      await this.push()
    } else {
      this.known = stable(local)
      this.emit({ status: 'idle', message: 'Los nuevos registros se guardarán en tu cuenta.' })
    }

    if (this.broken && this.state.status !== 'conflict') {
      this.emit({ status: 'error', message: 'Encontramos datos locales dañados. Se guardó una copia de recuperación en el navegador.' })
    }
  }

  /** Cambio del usuario (o carga del servidor, que ya llega como known). Escribe local y programa el guardado. */
  noteLocalChange(ws: Workspace): void {
    if (this.disposed || ws === this.current) return
    this.current = ws
    if (!writeLocalWorkspace(ws)) {
      this.emit({ status: 'error', message: 'No se pudo guardar en el navegador. Exportá un respaldo para conservar los cambios.' })
    }
    const json = stable(ws)
    this.pending = json !== this.known
    if (this.pending && this.ready && !this.paused && !isViewer()) this.schedule(CHANGE_DEBOUNCE_MS)
  }

  private async push(): Promise<void> {
    if (this.busy || this.paused || !this.ready || this.disposed || isViewer()) return
    const snapshot = this.current
    const json = stable(snapshot)
    if (json === this.known) {
      this.pending = false
      return
    }
    this.busy = true
    this.emit({ status: 'saving' })
    try {
      const r = await api<RemoteSave>('/api/workspace', {
        method: 'PUT',
        body: { revision: this.revision, data: snapshot },
        ...timeoutInit(),
      })
      this.revision = r.data.revision ?? this.revision
      this.known = json
      this.pending = stable(this.current) !== json
      this.emit({ status: 'saved', savedAt: r.data.updatedAt })
    } catch (e) {
      if (statusOf(e) === 409) {
        this.paused = true
        const remote = await this.fetchRemote()
        this.pending = true
        this.emit({ status: 'conflict', message: CONFLICT_MESSAGE, local: snapshot, remote })
      } else {
        this.pending = true
        const offline = typeof navigator !== 'undefined' && !navigator.onLine
        this.emit({
          status: offline ? 'offline' : 'error',
          message: messageOf(e, 'No se pudo guardar en Pulso. Conservamos la copia local para reintentar.'),
        })
      }
    } finally {
      this.busy = false
      if (this.pending && !this.paused && !this.disposed) this.schedule(RETRY_MS)
    }
  }

  /** Cambios de otra pestaña en las mismas claves: se pausa el guardado para no sobrescribir. */
  onExternalChange(): void {
    this.paused = true
    clearTimeout(this.timer)
    this.emit({
      status: 'conflict',
      message: 'Cambios en otra pestaña. Recargá o elegí una versión antes de guardar para evitar sobrescrituras.',
      local: this.current,
    })
  }

  /** Vuelve la conexión: sube lo pendiente o carga el estado inicial. */
  async onOnline(): Promise<void> {
    if (this.ready) await this.push()
    else await this.start()
  }

  /** Resuelve el panel de conflicto. 'download' lo hace la capa de store (no cambia el estado). */
  async resolveConflict(choice: 'download' | 'retry' | 'server'): Promise<void> {
    if (choice === 'download') return

    if (choice === 'server') {
      if (!this.hooks.confirm(PULL_CONFIRM)) return
      try {
        const r = await api<RemoteGet>('/api/workspace', timeoutInit())
        this.revision = r.data.revision ?? null
        this.paused = false
        this.ready = true
        if (r.data.exists && r.data.data) {
          this.applyRemote(normalizeWorkspace(r.data.data))
          this.emit({ status: 'saved', savedAt: r.data.updatedAt ?? undefined })
        } else {
          this.known = null
          this.pending = hasData(this.current)
          if (this.pending) await this.push()
        }
      } catch (e) {
        this.emit({ status: 'offline', message: messageOf(e, 'No se pudo cargar la versión del servidor.') })
      }
      return
    }

    // 'retry': sube la copia local sobre el servidor, sólo con confirmación si estaba en conflicto.
    if (this.paused && !this.hooks.confirm(RETRY_CONFIRM)) return
    if (!this.ready) {
      await this.start()
      if (!this.ready || this.paused) return
    }
    try {
      const r = await api<RemoteGet>('/api/workspace', timeoutInit())
      this.revision = r.data.revision ?? null
    } catch (e) {
      this.emit({ status: 'offline', message: messageOf(e, 'No se pudo conectar con Pulso.') })
      return
    }
    this.paused = false
    this.pending = true
    await this.push()
  }
}
