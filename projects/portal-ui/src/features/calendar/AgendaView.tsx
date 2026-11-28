import { CalendarDays } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { riseIn } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { CalendarMe, Job } from '@/lib/types'
import { JobChip } from './JobChip'
import { formatDayHeading, parseIso } from './dates'
import { canEditJob, groupByDate } from './jobs'

type Props = {
  jobs: Job[]
  me: CalendarMe | null
  onKeyMove: (job: Job, days: -1 | 1) => void
  todayKey: string
  assigneeName: (id: string) => string
  canCreate: boolean
  onOpen: (job: Job) => void
  onCreate: () => void
  animateKey: string
  /** Texto cuando no hay trabajos en el rango. */
  emptyText?: string
}

export function AgendaView({ jobs, me, onKeyMove, todayKey, assigneeName, canCreate, onOpen, onCreate, animateKey, emptyText }: Props) {
  const reduced = useReducedMotion() ?? false

  if (jobs.length === 0) {
    return (
      <EmptyState
        className="rounded-card border border-dashed border-hairline"
        icon={<CalendarDays />}
        title={emptyText ?? 'No hay trabajos en este rango.'}
        action={
          canCreate ? (
            <Button variant="outline" onClick={onCreate} className="rounded-full">
              Crear trabajo
            </Button>
          ) : undefined
        }
      />
    )
  }

  const groups = Array.from(groupByDate(jobs))
  // Índice global de cada fila, para que la entrada escalonada sea continua entre días.
  let offset = 0
  const offsets = groups.map(([, list]) => {
    const start = offset
    offset += list.length
    return start
  })

  return (
    <div key={animateKey} className="flex flex-col gap-6 animate-in fade-in-0 duration-200 motion-reduce:animate-none">
      {groups.map(([key, list], gi) => {
        const date = parseIso(key)
        const isToday = key === todayKey
        return (
          <section key={key} data-date={key} aria-labelledby={`agenda-${key}`} className="flex flex-col gap-2">
            <h3
              id={`agenda-${key}`}
              className={cn('text-caption uppercase tracking-[0.06em]', isToday ? 'text-primary' : 'text-[#8AA2B0]')}
            >
              {date ? formatDayHeading(date) : key}
              {isToday ? <span className="ml-2 normal-case tracking-normal text-foreground/70">Hoy</span> : null}
            </h3>
            <ul className="flex flex-col divide-y divide-hairline">
              {list.map((job, ri) => (
                <motion.li key={job.id} {...riseIn(offsets[gi] + ri, reduced)}>
                  <JobChip
                    job={job}
                    variant="row"
                    assigneeName={assigneeName(job.assignee)}
                    editable={canEditJob(me, job)}
                    draggable={false}
                    onOpen={onOpen}
                    onKeyMove={onKeyMove}
                  />
                </motion.li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
