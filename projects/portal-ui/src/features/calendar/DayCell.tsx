import { useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { toIso } from './dates'
import { JOB_DRAG_TYPE } from './jobs'

type Props = {
  date: Date
  isToday: boolean
  isOutside?: boolean
  /** Solo si el usuario puede crear: clic en la celda abre «Nuevo trabajo» para ese día. */
  onCreate?: (date: Date) => void
  /** Se llama al soltar un trabajo arrastrado sobre la celda. */
  onDropJob: (jobId: string, dateKey: string) => void
  className?: string
  style?: CSSProperties
  children: ReactNode
}

function carriesJob(e: DragEvent): boolean {
  return Array.from(e.dataTransfer?.types ?? []).includes(JOB_DRAG_TYPE)
}

/** Número del día. Hoy va dentro de un círculo mandarina con número oscuro. */
export function DayNumber({ date, isToday, className }: { date: Date; isToday: boolean; className?: string }) {
  if (isToday) {
    return (
      <span
        aria-label="Hoy"
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-sm font-semibold tabular-nums text-[#0A151C]',
          className,
        )}
      >
        {date.getDate()}
      </span>
    )
  }
  return (
    <span className={cn('flex size-7 shrink-0 items-center justify-center font-mono text-sm tabular-nums text-foreground', className)}>
      {date.getDate()}
    </span>
  )
}

export function DayCell({ date, isToday, isOutside = false, onCreate, onDropJob, className, style, children }: Props) {
  const dateKey = toIso(date)
  const [over, setOver] = useState(false)

  return (
    <div
      data-date={dateKey}
      data-today={isToday ? 'true' : undefined}
      tabIndex={-1}
      style={style}
      onClick={onCreate ? () => onCreate(date) : undefined}
      onDragOver={(e) => {
        if (!carriesJob(e)) return
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        if (!over) setOver(true)
      }}
      onDragLeave={(e) => {
        if (e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) return
        setOver(false)
      }}
      onDrop={(e) => {
        if (!carriesJob(e)) return
        e.preventDefault()
        setOver(false)
        const id = e.dataTransfer.getData(JOB_DRAG_TYPE)
        if (id) onDropJob(id, dateKey)
      }}
      className={cn(
        'relative flex min-w-0 flex-col gap-1 bg-surface-1 p-1.5 transition-colors duration-150',
        isOutside && 'opacity-40',
        over && 'bg-surface-2 ring-1 ring-inset ring-primary',
        onCreate && 'cursor-pointer hover:bg-surface-2/50',
        className,
      )}
    >
      {children}
    </div>
  )
}
