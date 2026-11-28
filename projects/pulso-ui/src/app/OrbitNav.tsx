import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { Bot, Building2, Calculator, FlaskConical, Home, Beaker, Radar, Search, Target, type LucideIcon } from 'lucide-react'
import brandMark from '@pulso-core/brand-mark.svg'
import { OrbitingSkills, type OrbitSkillItem } from '@/components/unlumen/orbiting-skills'
import { usePulso } from '@/data/store'
import { cn } from '@/lib/utils'
import { useRoute, type View } from './routes'

type NavEntry = { view: View; label: string; icon: LucideIcon }

// Orden fijo: define el orden de Tab y de las flechas. Rótulos de la app vieja (src/index.html).
const ENTRIES: readonly NavEntry[] = [
  { view: 'command', label: 'Inicio', icon: Home },
  { view: 'companies', label: 'Empresas', icon: Building2 },
  { view: 'workspace', label: 'Oportunidades', icon: Target },
  { view: 'radar', label: 'Radar local', icon: Radar },
  { view: 'research', label: 'Investigación', icon: Search },
  { view: 'benchmark', label: 'Escenarios', icon: Calculator },
  { view: 'demos', label: 'Demo Lab', icon: FlaskConical },
  { view: 'agent', label: 'Asistente IA', icon: Bot },
  { view: 'labs', label: 'Laboratorios', icon: Beaker },
]

// El botón (64 px) queda sobre el anillo en 225° (abajo-izquierda). Los ítems ocupan los demás
// lugares de una grilla de 10 posiciones de 36°, así que nunca tapan el botón y la órbita
// se abre hacia arriba-derecha, dentro de la pantalla.
const START_ANGLE = 261
const STEP = 36
const DURATION_S = 24
const MOBILE_QUERY = '(max-width: 767px)'
const HOVER_QUERY = '(hover: hover) and (pointer: fine)'

function matches(query: string): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(query).matches
}

function useOrbitRadius(): number {
  const read = () => (matches(MOBILE_QUERY) ? 112 : 144)
  const [radius, setRadius] = useState(read)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const media = window.matchMedia(MOBILE_QUERY)
    const onChange = () => setRadius(read())
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return radius
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

/**
 * Navegación flotante de Pulso (abajo-izquierda). Hover (puntero fino), clic, Enter o Espacio
 * abren la órbita; Esc, clic afuera o elegir un destino la cierran; «g» la abre.
 * Con la órbita cerrada, los destinos siguen en el DOM como botones sr-only (fuera del Tab).
 */
export function OrbitNav() {
  const { view, go } = useRoute()
  const { state } = usePulso()
  const companyCount = state.portfolio.companies.length
  const radius = useOrbitRadius()

  const [open, setOpen] = useState(false)
  // Abierta con clic o teclado: no se cierra al salir el puntero.
  const pinnedRef = useRef(false)
  const focusFirstRef = useRef(false)
  const navRef = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const openOrbit = useCallback((pinned: boolean) => {
    pinnedRef.current = pinned
    setOpen(true)
  }, [])

  const closeOrbit = useCallback((restoreFocus: boolean) => {
    pinnedRef.current = false
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus()
  }, [])

  const choose = (index: number) => {
    go(ENTRIES[index].view)
    closeOrbit(true)
  }

  // Esc, clic afuera y atajo «g» (document, para verlos aunque el foco esté en otro lado).
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        closeOrbit(true)
        return
      }
      if (e.key === 'g' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && !isEditable(e.target)) {
        if (!open) focusFirstRef.current = true
        openOrbit(true)
      }
    }
    const onPointerDown = (e: globalThis.PointerEvent) => {
      if (open && !navRef.current?.contains(e.target as Node)) closeOrbit(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, openOrbit, closeOrbit])

  // «g» enfoca el primer ítem, para que el teclado siga desde la órbita.
  useEffect(() => {
    if (open && focusFirstRef.current) {
      focusFirstRef.current = false
      navRef.current?.querySelector<HTMLButtonElement>('[data-orbit-item]')?.focus()
    }
  }, [open])

  const onPointerEnter = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && matches(HOVER_QUERY) && !open) openOrbit(false)
  }

  const onPointerLeave = () => {
    const focusInside = navRef.current?.contains(document.activeElement) ?? false
    if (!pinnedRef.current && !focusInside) closeOrbit(false)
  }

  const onTriggerClick = () => {
    if (open && pinnedRef.current) closeOrbit(false)
    else openOrbit(true)
  }

  // Foco que sale de la navegación cierra la órbita (Tab fuera, clic afuera sin pointerdown previo).
  const onBlur = (e: FocusEvent<HTMLElement>) => {
    if (open && !e.currentTarget.contains(e.relatedTarget as Node | null)) closeOrbit(false)
  }

  // Flechas, Inicio y Fin entre los ítems de la órbita (Tab ya recorre en orden).
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!open) return
    const buttons = Array.from(navRef.current?.querySelectorAll<HTMLButtonElement>('[data-orbit-item]') ?? [])
    const current = buttons.indexOf(e.target as HTMLButtonElement)
    if (current === -1) return
    let next: number | null = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (current + 1) % buttons.length
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (current - 1 + buttons.length) % buttons.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = buttons.length - 1
    if (next !== null) {
      e.preventDefault()
      buttons[next].focus()
    }
  }

  const activeIndex = ENTRIES.findIndex((entry) => entry.view === view)

  const items: OrbitSkillItem[] = ENTRIES.map((entry) => ({
    label: entry.label,
    icon: <entry.icon aria-hidden="true" />,
    badge:
      entry.view === 'companies' ? (
        <span id="company-count" className="inline-flex min-w-4 justify-center rounded-full bg-surface-2 px-1 text-[10px] font-medium leading-4 text-ink tabular">
          {companyCount}
        </span>
      ) : undefined,
  }))

  return (
    <>
    {/* Velo detrás de la órbita abierta: los íconos no se mezclan con el contenido de la página. */}
    <div
      aria-hidden="true"
      className={cn(
        'orbit-veil pointer-events-none fixed inset-0 z-40 backdrop-blur-md transition-opacity duration-200',
        open ? 'opacity-100' : 'opacity-0',
      )}
    />
    <nav
      aria-label="Principal"
      ref={navRef}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-50 md:bottom-6 md:left-6"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      <OrbitingSkills
        open={open}
        items={items}
        radius={radius}
        duration={DURATION_S}
        startAngle={START_ANGLE}
        step={STEP}
        // El anillo se corre lo justo para que ningún ítem (44 px + rótulo) quede fuera del borde izquierdo/inferior.
        offset={{ x: Math.max(radius * Math.SQRT1_2, radius - 12), y: -Math.max(radius * Math.SQRT1_2, radius - 12) - 16 }}
        activeIndex={activeIndex}
        onSelect={choose}
      >
        <button
          ref={triggerRef}
          type="button"
          aria-label="Navegación de Pulso"
          aria-expanded={open}
          onClick={onTriggerClick}
          className={cn(
            // Fondo medianoche fijo: el logo claro se lee igual en tema claro.
            'flex size-16 items-center justify-center rounded-full border border-hairline-strong bg-[#0A151C] shadow-lg',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1',
          )}
        >
          <img src={brandMark} alt="" width={36} height={36} aria-hidden="true" />
        </button>
      </OrbitingSkills>

      {!open && (
        <ul className="sr-only">
          {ENTRIES.map((entry, index) => (
            <li key={entry.view}>
              {/* tabIndex -1: visualmente oculto, no debe atrapar el foco del teclado. */}
              <button type="button" tabIndex={-1} aria-current={view === entry.view ? 'page' : undefined} onClick={() => choose(index)}>
                {entry.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </nav>
    </>
  )
}
