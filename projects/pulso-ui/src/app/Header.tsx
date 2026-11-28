import { useEffect, useState } from 'react'
import { Menu } from 'lucide-react'
import { ProgressiveBlur } from '@/components/motion-primitives/progressive-blur'
import { SyncIndicator } from '@/components/SyncIndicator'
import { Button } from '@/components/ui/button'
import { useAccess } from '@/lib/access'
import { cn } from '@/lib/utils'
import { currentTheme, toggleTheme, type Theme } from './theme'
import type { View } from './routes'
import { VIEW_META, emitShellAction } from './views'

const SCROLL_THRESHOLD = 8

type HeaderProps = {
  view: View
  onOpenMenu: () => void
}

export function Header({ view, onOpenMenu }: HeaderProps) {
  const { canEdit } = useAccess()
  const crumb = VIEW_META[view].crumb
  const scrolled = useScrolled()
  // El valor real vive en <html data-theme>; el estado solo refresca el rótulo del botón.
  const [theme, setTheme] = useState<Theme>(() => currentTheme())
  const isDark = theme === 'dark'

  return (
    <div className="sticky top-0 z-30">
      <header className="glass flex h-[52px] items-center justify-between gap-3 px-4 md:px-8">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Abrir navegación"
            className="inline-flex size-11 items-center justify-center rounded-control text-ink-2 hover:bg-surface-2 hover:text-ink md:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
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
          <span
            id="ai-chip"
            className="hidden h-8 items-center rounded-full border border-hairline-strong px-3 text-caption text-ink-2 sm:inline-flex"
          >
            Configurar IA
          </span>
          <button
            type="button"
            id="theme-toggle"
            onClick={() => setTheme(toggleTheme())}
            aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
            className="inline-flex h-11 items-center gap-2 rounded-control px-2 text-caption text-ink-2 hover:bg-surface-2 hover:text-ink md:h-8"
          >
            <span aria-hidden="true">{isDark ? '☼' : '◐'}</span>
            <b className="hidden font-medium sm:inline">{isDark ? 'Claro' : 'Oscuro'}</b>
          </button>
          {canEdit ? (
            <Button
              id="quick-add"
              variant="ghost"
              size="sm"
              onClick={() => emitShellAction('add-company', view)}
              className="hidden sm:inline-flex"
            >
              + Empresa
            </Button>
          ) : null}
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
