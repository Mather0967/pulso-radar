import { AnimatedNumber } from '@/components/motion-primitives/animated-number'
import { SlidingNumber } from '@/components/motion-primitives/sliding-number'
import { round2 } from './finance'

/** USD entero con animación de conteo. Null = dato pendiente; el negativo se muestra con signo. */
export function MoneyFigure({ value, className }: { value: number | null | undefined; className?: string }) {
  if (value === null || value === undefined) return <span className={className}>Pendiente</span>
  const rounded = Math.round(value)
  return (
    <span className={className}>
      USD <AnimatedNumber value={rounded} />
    </span>
  )
}

/** Horas con dos decimales y separador es-UY. Null = pendiente. */
export function HoursFigure({ value, className }: { value: number | null | undefined; className?: string }) {
  if (value === null || value === undefined) return <span className={className}>Pendiente</span>
  return (
    <div className={`inline-flex items-center ${className ?? ''}`}>
      <SlidingNumber value={round2(value)} decimalSeparator="," />
    </div>
  )
}
