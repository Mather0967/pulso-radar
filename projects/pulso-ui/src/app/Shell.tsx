import { Suspense, useEffect, useState } from 'react'
import { ConflictPanel } from '@/components/ConflictPanel'
import { TransitionPanel } from '@/components/motion-primitives/transition-panel'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from './Header'
import { PageHead } from './PageHead'
import { Sidebar } from './Sidebar'
import { VIEWS, useRoute } from './routes'
import { VIEW_COMPONENTS } from './views'

const DESKTOP_QUERY = '(min-width: 768px)'

const PANEL_VARIANTS = {
  enter: { opacity: 0, y: 8 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
}

/** Sin matchMedia (pruebas) se asume escritorio. Una sola Sidebar montada: nunca hay dos «Empresas». */
function useIsDesktop(): boolean {
  const supported = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  const [desktop, setDesktop] = useState(() => !supported || window.matchMedia(DESKTOP_QUERY).matches)

  useEffect(() => {
    if (!supported) return
    const media = window.matchMedia(DESKTOP_QUERY)
    const onChange = () => setDesktop(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [supported])

  return desktop
}

function ViewSkeleton() {
  return (
    <div role="status" aria-label="Cargando vista" className="flex flex-col gap-4 pt-2">
      <Skeleton className="h-10 w-1/3" />
      <Skeleton className="h-40 w-full rounded-card" />
      <Skeleton className="h-40 w-full rounded-card" />
    </div>
  )
}

export default function Shell() {
  const { view } = useRoute()
  const desktop = useIsDesktop()
  const [menuOpen, setMenuOpen] = useState(false)

  // Una pestaña por vista (en el orden de VIEWS); solo la activa se monta.
  const panels = VIEWS.map((name) => {
    const Component = VIEW_COMPONENTS[name]
    return (
      <Suspense key={name} fallback={<ViewSkeleton />}>
        <Component />
      </Suspense>
    )
  })

  const sidebar = <Sidebar onNavigate={() => setMenuOpen(false)} />

  return (
    <div className="min-h-screen md:grid md:grid-cols-[248px_minmax(0,1fr)]">
      {desktop ? (
        <aside className="sticky top-0 h-screen border-r border-hairline bg-[var(--stage)]">{sidebar}</aside>
      ) : (
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="left" className="w-[280px] border-hairline bg-surface-1 p-0">
            <SheetTitle className="sr-only">Navegación</SheetTitle>
            <SheetDescription className="sr-only">Secciones de Pulso</SheetDescription>
            {sidebar}
          </SheetContent>
        </Sheet>
      )}

      <div className="flex min-w-0 flex-col">
        <Header view={view} onOpenMenu={() => setMenuOpen(true)} />
        <main className="min-w-0 pb-16">
          <PageHead view={view} />
          <div className="min-w-0 px-4 md:px-8">
            <TransitionPanel activeIndex={VIEWS.indexOf(view)} variants={PANEL_VARIANTS}>
              {panels}
            </TransitionPanel>
          </div>
        </main>
      </div>

      <ConflictPanel />
    </div>
  )
}
