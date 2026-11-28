import { useEffect, useState } from 'react'
import { ProgressiveBlur } from '@/components/motion-primitives/progressive-blur'
import { BackupMenu } from '@/components/BackupMenu'
import { SyncIndicator } from '@/components/SyncIndicator'
import { ThemeSwitch } from '@/components/unlumen/theme-switch'
import { cn } from '@/lib/utils'
import type { View } from './routes'
import { VIEW_META } from './views'

const SCROLL_THRESHOLD = 8

type HeaderProps = {
  view: View
}

export function Header({ view }: HeaderProps) {
  const crumb = VIEW_META[view].crumb
  const scrolled = useScrolled()

  return (
    <div className="sticky top-0 z-30">
      <header className="glass flex h-[52px] items-center justify-between gap-3 px-4 md:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex min-w-0 items-center gap-2 text-body">
            <span id="breadcrumb" className="truncate font-medium text-ink">
              {crumb}
            </span>
            <span aria-hidden="true" className="text-ink-3">
              /
            </span>
            <span className="hidden text-ink-3 sm:inline">Workspace</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <SyncIndicator />
          <BackupMenu />
          <ThemeSwitch id="theme-toggle" className="size-11 md:size-9" />
        </div>
      </header>
      <div
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-x-0 top-full h-6 transition-opacity duration-200', scrolled ? 'opacity-100' : 'opacity-0')}
      >
        <ProgressiveBlur direction="top" className="absolute inset-0" />
      </div>
    </div>
  )
}

/** true cuando la página bajó más de 8 px (activa el desenfoque bajo la barra). */
function useScrolled(): boolean {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return scrolled
}
