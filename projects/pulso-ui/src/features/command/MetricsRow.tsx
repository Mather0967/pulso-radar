import { useRef, type ReactNode } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import { AnimatedNumber } from '@/components/motion-primitives/animated-number'
import { cn } from '@/lib/utils'

export interface MetricsRowProps {
  total: number
  companies: number
  ready: number
  demos: number
}

/** Los números entran contando la primera vez que la fila se ve. Con reduced motion aparecen de una. */
export function MetricsRow({ total, companies, ready, demos }: MetricsRowProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref, { once: true, amount: 0.4 })
  const live = reduced || inView

  const spring = { bounce: 0, duration: 1200 }
  const shown = (value: number) => (live ? value : 0)

  return (
    <div ref={ref} className="grid gap-3 md:grid-cols-4">
      <article className="surface rounded-card p-5 md:col-span-2 md:row-span-2 md:flex md:flex-col md:justify-between">
        <span className="eyebrow">OPORTUNIDAD MENSUAL ESTIMADA</span>
        <strong
          id="total-opportunity"
          className="mt-3 block text-display font-semibold tabular-nums text-foreground"
        >
          <span>USD </span>
          {reduced ? (
            Math.round(total).toLocaleString('es-UY')
          ) : (
            <AnimatedNumber value={shown(Math.round(total))} springOptions={spring} />
          )}
        </strong>
        <small className="mt-3 block text-caption text-[#8AA2B0]">
          Rango orientativo de la cartera. No es ahorro confirmado.
        </small>
      </article>

      <MetricCard id="metric-companies" label="EMPRESAS EN CARTERA" note="Manuales + radar guardado">
        {reduced ? companies : <AnimatedNumber value={shown(companies)} springOptions={spring} />}
      </MetricCard>
      <MetricCard id="metric-ready" label="LISTAS PARA DIAGNÓSTICO" note="Con datos suficientes">
        {reduced ? ready : <AnimatedNumber value={shown(ready)} springOptions={spring} />}
      </MetricCard>
      <MetricCard id="metric-demos" label="DEMOS PREPARADAS" note="Prototipos locales" className="md:col-span-2">
        {reduced ? demos : <AnimatedNumber value={shown(demos)} springOptions={spring} />}
      </MetricCard>
    </div>
  )
}

function MetricCard({
  id,
  label,
  note,
  children,
  className,
}: {
  id: string
  label: string
  note: string
  children: ReactNode
  className?: string
}) {
  return (
    <article className={cn('surface rounded-card p-5', className)}>
      <span className="eyebrow">{label}</span>
      <strong id={id} className="mt-2 block text-title font-semibold tabular-nums text-foreground">
        {children}
      </strong>
      <small className="mt-1 block text-caption text-[#8AA2B0]">{note}</small>
    </article>
  )
}
