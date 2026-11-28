import { useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import type { Company } from '@/data/types'
import { useRoute } from '@/app/routes'
import { maturity } from './metrics'

gsap.registerPlugin(ScrollTrigger, useGSAP)

export interface PortfolioMapProps {
  ranked: Company[]
}

/**
 * Mapa de cartera: una barra por empresa con su madurez digital. Las barras crecen desde 0
 * cuando el mapa entra en pantalla (una sola vez). Con reduced motion aparecen ya dibujadas.
 */
export function PortfolioMap({ ranked }: PortfolioMapProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const { go } = useRoute()
  const key = ranked.map((c) => `${c.id}:${maturity(c)}`).join('|')

  useGSAP(
    () => {
      if (reduced || !ref.current) return
      const fills = ref.current.querySelectorAll<HTMLElement>('[data-bar]')
      if (fills.length === 0) return
      gsap.from(fills, {
        scaleY: 0,
        transformOrigin: '50% 100%',
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.06,
        scrollTrigger: {
          trigger: ref.current,
          start: 'top 85%',
          once: true,
          scrub: false,
        },
      })
    },
    { scope: ref, dependencies: [reduced, key] },
  )

  if (ranked.length === 0) {
    return (
      <div id="portfolio-map" className="portfolio-map">
        <div className="empty-state px-2 py-6 text-body text-[#8AA2B0]">El mapa aparecerá con la cartera.</div>
      </div>
    )
  }

  return (
    <div id="portfolio-map" ref={ref} className="portfolio-map flex flex-wrap items-end gap-3">
      {ranked.map((company) => {
        const score = maturity(company)
        const barPx = Math.max(28, score * 1.35)
        return (
          <button
            key={company.id}
            type="button"
            title={`Madurez digital observada: ${score}/100`}
            aria-label={`${company.name}, madurez digital ${score} de 100`}
            onClick={() => go('workspace', company.id)}
            className="portfolio-bar relative flex min-h-[44px] min-w-[96px] flex-1 flex-col justify-end overflow-hidden rounded-card px-3 pb-3 pt-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span
              aria-hidden="true"
              data-bar
              className="absolute inset-x-0 bottom-0 rounded-t-card border-t border-hairline-strong bg-surface-2"
              style={{ height: `${barPx}px` }}
            />
            <span className="relative block truncate text-caption font-semibold text-foreground">{company.name}</span>
            <small className="relative block text-caption tabular-nums text-[#8AA2B0]">{score}/100</small>
          </button>
        )
      })}
    </div>
  )
}
