import { useEffect, useState } from 'react'
import { usePulso } from '@/data/store'
import type { SyncState } from '@/data/types'
import { cn } from '@/lib/utils'

const relative = new Intl.RelativeTimeFormat('es', { numeric: 'always' })

/** «hace 3 minutos», «hace un momento»… a partir de la marca de guardado. */
export function savedAgo(savedAt: string, now: number): string {
  const at = Date.parse(savedAt)
  if (Number.isNaN(at)) return 'Guardado en Pulso'
  const seconds = Math.max(0, Math.round((now - at) / 1000))
  if (seconds < 45) return 'Guardado hace un momento'
  if (seconds < 3600) return `Guardado ${relative.format(-Math.round(seconds / 60), 'minute')}`
  if (seconds < 86400) return `Guardado ${relative.format(-Math.round(seconds / 3600), 'hour')}`
  return `Guardado ${relative.format(-Math.round(seconds / 86400), 'day')}`
}

type Tone = 'pending' | 'progress' | 'done' | 'blocked'

const TONE: Record<SyncState['status'], Tone> = {
  idle: 'pending',
  saving: 'progress',
  saved: 'done',
  offline: 'pending',
  conflict: 'blocked',
  error: 'blocked',
}

const DOT: Record<Tone, string> = {
  pending: 'bg-status-pending',
  progress: 'bg-status-progress animate-pulse motion-reduce:animate-none',
  done: 'bg-status-done',
  blocked: 'bg-status-blocked',
}

/** Indicador de guardado. Lee `usePulso().sync`; no tiene estado propio salvo el reloj para «hace X». */
export function SyncIndicator() {
  const { sync } = usePulso()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (sync.status !== 'saved') return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [sync.status, sync.savedAt])

  const tone = TONE[sync.status]
  const text = labelFor(sync, now)

  return (
    <span
      role="status"
      aria-live="polite"
      data-state={sync.status}
      title={sync.message || undefined}
      className="inline-flex h-8 max-w-[220px] items-center gap-2 rounded-full border border-hairline px-3 text-caption text-ink-2"
    >
      <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', DOT[tone])} />
      <span className="truncate">{text}</span>
    </span>
  )
}

function labelFor(sync: SyncState, now: number): string {
  switch (sync.status) {
    case 'saving':
      return 'Guardando…'
    case 'saved':
      return sync.savedAt ? savedAgo(sync.savedAt, now) : 'Guardado en Pulso'
    case 'offline':
      return 'Sin conexión'
    case 'conflict':
      return 'Revisar conflicto'
    case 'error':
      return 'Copia local pendiente'
    default:
      return 'Listo'
  }
}
