import { useReducedMotion } from 'motion/react'
import { TextEffect } from '@/components/motion-primitives/text-effect'
import { Button } from '@/components/ui/button'
import { useAccess } from '@/lib/access'
import { useRoute, type View } from './routes'
import { VIEW_META, emitShellAction } from './views'

// Vistas donde se usa IA.
const AI_VIEWS: View[] = ['workspace', 'research', 'agent']

type PageHeadProps = { view: View }

export function PageHead({ view }: PageHeadProps) {
  const meta = VIEW_META[view]
  const { go } = useRoute()
  const { canEdit } = useAccess()
  const reduced = useReducedMotion()
  // Crear o agregar escribe datos: en modo solo lectura el botón no se muestra.
  const writes = meta.primaryAction !== 'open-dossier'
  // Empresas y Laboratorios ya traen su propio botón en la vista: no se duplica arriba.
  const showPrimary = (!writes || canEdit) && view !== 'companies' && view !== 'labs'

  return (
    <section className="flex flex-col gap-5 px-4 pb-6 pt-6 md:flex-row md:items-end md:justify-between md:px-8 md:pt-8">
      <div className="min-w-0 max-w-[68ch]">
        <p id="page-kicker" className="eyebrow">
          {meta.kicker}
        </p>
        <h1 id="page-title" className="mt-2 text-display text-ink">
          {reduced ? (
            meta.title
          ) : (
            // La clave por vista reinicia la entrada al cambiar de página.
            <TextEffect key={view} as="span" per="word" preset="fade-in-blur" className="block">
              {meta.title}
            </TextEffect>
          )}
        </h1>
        <p id="page-copy" className="mt-3 text-body text-ink-2">
          {meta.copy}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {AI_VIEWS.includes(view) ? (
          <Button id="api-settings" variant="secondary" onClick={() => go('agent')}>
            <span aria-hidden="true">⌁</span> Configurar IA
          </Button>
        ) : null}
        {showPrimary ? (
          <Button id="primary-action" onClick={() => emitShellAction(meta.primaryAction, view)}>
            {meta.primaryLabel}
          </Button>
        ) : null}
      </div>
    </section>
  )
}
