import type { ReactElement, ReactNode } from 'react'
import { AnimatedBackground } from '@/components/motion-primitives/animated-background'
import { SlidingNumber } from '@/components/motion-primitives/sliding-number'
import { usePulso } from '@/data/store'
import { SPRING } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useRoute, type View } from './routes'

type NavItem = { view: View; icon: string; label: string; badge?: ReactNode }
type NavGroup = { heading: string; items: NavItem[] }

// Textos y símbolos de la app vieja (src/index.html). «Laboratorios» es nuevo.
const GROUPS: NavGroup[] = [
  {
    heading: 'TU ESPACIO',
    items: [
      { view: 'command', icon: '⌂', label: 'Inicio' },
      { view: 'companies', icon: '◫', label: 'Empresas' },
      { view: 'workspace', icon: '◎', label: 'Oportunidades' },
    ],
  },
  {
    heading: 'EXPLORAR Y CONSTRUIR',
    items: [
      { view: 'radar', icon: '◉', label: 'Radar local' },
      { view: 'research', icon: '↗', label: 'Investigación' },
      { view: 'benchmark', icon: '≋', label: 'Escenarios' },
      {
        view: 'demos',
        icon: '◇',
        label: 'Demo Lab',
        badge: <em className="text-[10px] font-medium not-italic tracking-[0.08em] text-primary">LIVE</em>,
      },
      { view: 'labs', icon: '▣', label: 'Laboratorios' },
    ],
  },
  {
    heading: 'HERRAMIENTAS',
    items: [{ view: 'agent', icon: '✳', label: 'Asistente IA' }],
  },
]

// Los encabezados viajan como hijos del mismo AnimatedBackground (un solo indicador que se desliza).
// Llevan un prefijo y pointer-events-none: nunca se activan.
const HEADING_PREFIX = 'heading:'

type SidebarProps = {
  /** Se llama tras navegar (cierra el menú en móvil). */
  onNavigate?: () => void
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { view: current, go } = useRoute()
  const { state } = usePulso()
  const companyCount = state.portfolio.companies.length

  const children: ReactElement<{ 'data-id': string }>[] = GROUPS.flatMap((group, groupIndex) => [
    <div
      key={`${HEADING_PREFIX}${groupIndex}`}
      data-id={`${HEADING_PREFIX}${groupIndex}`}
      className={cn(
        'pointer-events-none px-3 pb-2 font-mono text-caption tracking-[0.08em] text-ink-3',
        groupIndex > 0 && 'mt-5',
      )}
    >
      {group.heading}
    </div>,
    ...group.items.map((item) => (
      <button
        key={item.view}
        type="button"
        data-id={item.view}
        aria-current={current === item.view ? 'page' : undefined}
        className="h-11 w-full rounded-control px-3 text-left text-body text-ink-2 transition-colors hover:text-ink md:h-9"
      >
        {/* AnimatedBackground envuelve este contenido en un div de capa: el flex va en un span propio. */}
        <span className="flex w-full items-center gap-3">
          <span aria-hidden="true" className="w-4 shrink-0 text-center text-ink-3">
            {item.icon}
          </span>
          <span className="flex flex-1 items-center gap-2">
            {item.label}
            {item.badge}
          </span>
          {item.view === 'companies' ? (
            <span id="company-count" className="inline-flex text-ink-3 tabular">
              <SlidingNumber value={companyCount} />
            </span>
          ) : null}
        </span>
      </button>
    )),
  ])

  return (
    <nav aria-label="Navegación principal" className="flex h-full flex-col justify-between gap-6 p-4">
      <div>
        <a href="#/command" aria-label="Pulso por RIVECT" className="flex items-center gap-3 rounded-control px-3 py-2">
          <img src="/brand-mark.svg" alt="" width={36} height={36} />
          <span className="flex flex-col leading-none">
            <span className="text-title font-semibold tracking-[-0.02em] text-ink">
              pulso<span className="text-primary">.</span>
            </span>
            <small className="mt-1 text-caption text-ink-3">by RIVECT</small>
          </span>
        </a>
        <p className="mt-3 px-3 font-mono text-caption tracking-[0.08em] text-ink-3">INTELIGENCIA QUE MUEVE</p>

        <div className="mt-6">
          <AnimatedBackground
            defaultValue={current}
            onValueChange={(id) => {
              if (!id || id.startsWith(HEADING_PREFIX)) return
              go(id as View)
              onNavigate?.()
            }}
            transition={SPRING}
            className="rounded-control border border-hairline-strong bg-surface-2"
          >
            {children}
          </AnimatedBackground>
        </div>
      </div>

      <div className="flex items-center gap-3 px-3 text-caption text-ink-3">
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-status-done" />
        <div>
          <b className="block font-medium text-ink-2">Pulso Intelligence</b>
          <small>Rivera / Livramento</small>
        </div>
      </div>
    </nav>
  )
}
