import { Suspense } from 'react'
import { ConflictPanel } from '@/components/ConflictPanel'
import { TransitionPanel } from '@/components/motion-primitives/transition-panel'
import { Skeleton } from '@/components/ui/skeleton'
import { Header } from './Header'
import { OrbitNav } from './OrbitNav'
import { PageHead } from './PageHead'
import { VIEWS, useRoute } from './routes'
import { VIEW_COMPONENTS } from './views'

const PANEL_VARIANTS = {
  enter: { opacity: 0, y: 8 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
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

  // Una pestaña por vista (en el orden de VIEWS); solo la activa se monta.
  const panels = VIEWS.map((name) => {
    const Component = VIEW_COMPONENTS[name]
    return (
      <Suspense key={name} fallback={<ViewSkeleton />}>
        <Component />
      </Suspense>
    )
  })

  return (
    <div className="min-h-screen">
      <div className="flex min-w-0 flex-col">
        <Header view={view} />
        <main className="mx-auto w-full min-w-0 max-w-[1280px] pb-28">
          <PageHead view={view} />
          <div className="min-w-0 px-4 md:px-8">
            <TransitionPanel activeIndex={VIEWS.indexOf(view)} variants={PANEL_VARIANTS}>
              {panels}
            </TransitionPanel>
          </div>
        </main>
      </div>

      <OrbitNav />
      <ConflictPanel />
    </div>
  )
}
