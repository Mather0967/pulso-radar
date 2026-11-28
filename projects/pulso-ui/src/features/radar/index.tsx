import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { toast } from 'sonner'
import { usePulso } from '@/data/store'
import { api } from '@/lib/api'
import { useAccess } from '@/lib/access'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmptyState } from '@/components/ui/empty-state'
import { ShimmerSkeleton } from '@/components/unlumen/shimmer-skeleton'
import {
  LIST_LIMIT,
  REGION_OPTIONS,
  businessKey,
  describeError,
  filterBusinesses,
  newBusinesses,
  timeoutSignal,
  toCompany,
  type AgentState,
  type BusinessCapture,
} from './model'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const DEFAULT_REGION = 'frontera'
const SKELETON_ROWS = 5

/**
 * Radar (`radar`): registros de OpenStreetMap para incorporar a la cartera.
 * Lista sin scroll interno (la página scrollea), seleccionable, con reveal por lotes al entrar en vista.
 */
export default function RadarView() {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const reduced = !!useReducedMotion()
  const companies = state.portfolio.companies

  const [region, setRegion] = useState(DEFAULT_REGION)
  const [query, setQuery] = useState('')
  const [capture, setCapture] = useState<BusinessCapture | null>(null)
  const [loading, setLoading] = useState(false)
  const [freshLoad, setFreshLoad] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const requestRef = useRef(0)
  const listRef = useRef<HTMLDivElement>(null)

  // Solo la respuesta más reciente escribe en pantalla: cambiar de región no deja datos viejos.
  const load = useCallback(async (nextRegion: string, fresh: boolean) => {
    const id = ++requestRef.current
    setLoading(true)
    setFreshLoad(fresh)
    setError(null)
    try {
      let data: BusinessCapture | null | undefined = null
      if (!fresh) {
        const { data: agent } = await api<AgentState>('/api/agent/state', { signal: timeoutSignal(10000) })
        data = agent.businesses
      }
      if (!data) {
        const res = await api<BusinessCapture>(`/api/businesses?region=${encodeURIComponent(nextRegion)}`, {
          signal: timeoutSignal(35000),
        })
        data = res.data
      }
      if (!Array.isArray(data?.elements)) throw new Error('Fuente no disponible')
      if (id === requestRef.current) setCapture(data)
    } catch (caught) {
      if (id === requestRef.current) setError(describeError(caught, 'Fuente no disponible'))
    } finally {
      if (id === requestRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(DEFAULT_REGION, false)
  }, [load])

  const elements = useMemo(() => capture?.elements ?? [], [capture])
  const matches = useMemo(() => filterBusinesses(elements, query), [elements, query])
  const visible = useMemo(() => matches.slice(0, LIST_LIMIT), [matches])
  const visibleKey = visible.map(businessKey).join('|')

  // Reveal por lotes: cada tanda entra con opacidad y 8 px de desplazamiento, una sola vez.
  // Con reduced motion no se toca ningún estilo: las filas quedan visibles.
  useGSAP(
    () => {
      if (reduced || !listRef.current) return
      const rows = listRef.current.querySelectorAll<HTMLElement>('[data-radar-row]')
      if (rows.length === 0) return
      gsap.set(rows, { opacity: 0, y: 8 })
      ScrollTrigger.batch(rows, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', stagger: 0.04, overwrite: true }),
      })
    },
    { scope: listRef, dependencies: [reduced, visibleKey] },
  )

  function changeRegion(value: string) {
    setRegion(value)
    setSelected(new Set())
    void load(value, true)
  }

  function toggle(key: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  function importSelected() {
    const picked = elements.filter((b) => selected.has(businessKey(b)))
    if (picked.length === 0) {
      toast('Seleccioná al menos una empresa del radar.')
      return
    }
    const fresh = newBusinesses(picked, companies)
    if (fresh.length > 0) {
      const now = new Date().toISOString()
      dispatch({ type: 'company/import', companies: fresh.map((b) => toCompany(b, crypto.randomUUID(), now)) })
    }
    setSelected(new Set())
    toast(`${fresh.length} empresas agregadas desde OSM.`)
  }

  const statusText = loading
    ? freshLoad
      ? 'Consultando OpenStreetMap…'
      : 'Cargando la última captura…'
    : error
      ? `No se pudo actualizar: ${error}.${capture ? ' Se conservan los datos ya visibles.' : ''}`
      : capture
        ? `${elements.length} registros · ${new Date(capture.fetchedAt).toLocaleString('es-UY')} · fuente OpenStreetMap${capture.cached ? ' · en caché' : ''}${capture.warning ? ' · ' + capture.warning : ''}`
        : 'Cargando la última captura disponible…'

  return (
    <div id="radar-view" className="space-y-5">
      <section className="surface rounded-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">OPENSTREETMAP · RIVERA / LIVRAMENTO</p>
            <h2 className="mt-1 text-headline font-semibold text-foreground">Empresas para incorporar</h2>
          </div>
          <Button id="refresh-radar" variant="secondary" disabled={loading} onClick={() => void load(region, true)}>
            Actualizar fuente
          </Button>
        </div>

        <div className="mt-4 flex flex-col gap-2 md:flex-row md:items-center">
          <select
            aria-label="Región"
            value={region}
            onChange={(event) => changeRegion(event.target.value)}
            className="h-11 rounded-control border border-hairline bg-surface-1 px-3 text-body text-foreground md:h-9 md:w-64"
          >
            {REGION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Input
            id="radar-search"
            type="search"
            aria-label="Buscar por nombre o rubro"
            placeholder="Buscar por nombre o rubro"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="md:flex-1"
          />
          {canEdit && (
            <Button id="import-selected" onClick={importSelected}>
              Agregar seleccionadas
            </Button>
          )}
        </div>

        <p id="radar-status" role="status" aria-live="polite" className="mt-3 text-caption text-[#8AA2B0]">
          {statusText}
        </p>

        {loading && !capture ? (
          <div aria-hidden="true" className="mt-4 space-y-2">
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <ShimmerSkeleton key={index} animate={!reduced} className="h-11 w-full rounded-control" />
            ))}
          </div>
        ) : (
          <div id="radar-list" ref={listRef} className="mt-4 grid gap-2">
            {visible.map((business) => {
              const key = businessKey(business)
              return (
                <label
                  key={key}
                  data-radar-row
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control border border-hairline px-3 py-2 hover:bg-surface-2"
                >
                  {canEdit && (
                    <input
                      type="checkbox"
                      data-radar-id={key}
                      checked={selected.has(key)}
                      onChange={() => toggle(key)}
                      className="size-5 shrink-0 accent-[#FF762E]"
                    />
                  )}
                  <span className="min-w-0">
                    <b className="block truncate font-semibold text-foreground">{business.tags.name}</b>
                    <small className="text-caption text-[#8AA2B0]">{business.tags.shop} · registro OSM</small>
                  </span>
                </label>
              )
            })}
            {capture && visible.length === 0 && <EmptyState title="No hay resultados." />}
          </div>
        )}

        {matches.length > LIST_LIMIT && (
          <p className="mt-3 text-caption text-[#8AA2B0]">
            Mostrando {LIST_LIMIT} de {matches.length}. Buscá para acotar la lista.
          </p>
        )}

        <p className="mt-4 text-caption text-[#8AA2B0]">
          © OpenStreetMap contributors, ODbL. Un registro nuevo no significa una empresa nueva ni intención de compra.
        </p>
      </section>
    </div>
  )
}
