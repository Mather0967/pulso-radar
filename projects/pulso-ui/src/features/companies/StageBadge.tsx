import { useReducedMotion } from 'motion/react'
import { GlowingBadge } from '@/components/unlumen/glowing-badge'
import { cn } from '@/lib/utils'

/** Orden del pipeline de la app vieja (companyStage) con las etapas de STAGES. Más adelante = más avanzada. */
const STAGE_ORDER = ['Detectada', 'Investigando', 'Diagnosticada', 'Demo lista', 'Reunión', 'Propuesta', 'Piloto', 'Cliente'] as const

/** Tono por etapa: tempranas en pizarra/crema tenue; avanzadas, cada vez más mandarina. */
const TONES: Record<string, string> = {
  Detectada: 'border-hairline bg-surface-2 text-ink-3',
  Investigando: 'border-hairline-strong bg-surface-2 text-ink-2',
  Diagnosticada: 'border-primary/25 bg-primary/10 text-ink',
  'Demo lista': 'border-primary/40 bg-primary/20 text-ink',
  Reunión: 'border-primary/50 bg-primary/30 text-ink',
  Propuesta: 'border-primary/60 bg-primary/45 text-ink',
  Piloto: 'border-primary/70 bg-primary/70 text-primary-foreground',
  Cliente: 'border-primary bg-primary text-primary-foreground',
  Archivada: 'border-hairline bg-transparent text-ink-3',
}

/** Brillo animado solo en la etapa más avanzada o en la que marca «lista». */
const GLOWING = new Set(['Demo lista', STAGE_ORDER[STAGE_ORDER.length - 1]])

/** Etapa de empresa como GlowingBadge. El pulso se apaga con reduced motion. */
export function StageBadge({ stage }: { stage: string }) {
  const reduced = useReducedMotion()
  const glowing = GLOWING.has(stage)
  const tone = TONES[stage] ?? TONES.Detectada

  return (
    <GlowingBadge variant="neutral" dot pulse={glowing && !reduced} className={cn('border', tone)} data-stage={stage}>
      {stage}
    </GlowingBadge>
  )
}
