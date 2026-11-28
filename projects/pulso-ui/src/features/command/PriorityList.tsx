import { useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import type { Company } from '@/data/types'
import { AnimatedGroup } from '@/components/motion-primitives/animated-group'
import { InView } from '@/components/motion-primitives/in-view'
import { EmptyState } from '@/components/ui/empty-state'
import { Button } from '@/components/ui/button'
import { emitShellAction } from '@/app/views'
import { useRoute } from '@/app/routes'
import { cn } from '@/lib/utils'
import { evidenceCount, money, nextAction, opportunity } from './metrics'

export interface PriorityListProps {
  ranked: Company[]
  canEdit: boolean
}

/** Cola priorizada. Clic en una fila abre el expediente de esa empresa. */
export function PriorityList({ ranked, canEdit }: PriorityListProps) {
  const { go } = useRoute()
  const reduced = useReducedMotion()

  if (ranked.length === 0) {
    return (
      <div id="priority-list">
        <EmptyState
          title="Cola de investigación vacía"
          description="Agregá la primera empresa para crear una cola de investigación."
          action={
            canEdit ? (
              <Button onClick={() => emitShellAction('add-company', 'command')}>Agregar empresa</Button>
            ) : undefined
          }
        />
      </div>
    )
  }

  const rows = ranked.map((company, index) => (
    <button
      key={company.id}
      type="button"
      onClick={() => go('workspace', company.id)}
      className="priority-row surface flex min-h-[44px] w-full items-center gap-4 rounded-card p-4 text-left transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="w-6 shrink-0 text-caption font-semibold tabular-nums text-[#8AA2B0]">{index + 1}</span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-body font-semibold text-foreground">{company.name}</b>
        <span className="block text-caption text-[#8AA2B0]">
          {nextAction(company)} · {evidenceCount(company)} evidencias
        </span>
      </span>
      <span className={cn('shrink-0 text-caption tabular-nums', opportunity(company) ? 'text-foreground' : 'text-[#8AA2B0]')}>
        {opportunity(company) ? `${money(opportunity(company))}/mes` : 'Sin estimar'}
      </span>
    </button>
  ))

  const body: ReactNode = reduced ? (
    <div className="grid gap-2">{rows}</div>
  ) : (
    <InView once as="div">
      <AnimatedGroup preset="blur-slide" className="grid gap-2">
        {rows}
      </AnimatedGroup>
    </InView>
  )

  return <div id="priority-list">{body}</div>
}
