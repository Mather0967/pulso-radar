import { useEffect, useRef } from 'react'
import type { Company } from '@/data/types'
import { Button } from '@/components/ui/button'
import {
  MorphingDialog,
  MorphingDialogClose,
  MorphingDialogContainer,
  MorphingDialogContent,
  MorphingDialogTrigger,
} from '@/components/motion-primitives/morphing-dialog'
import { Dossier } from '@/features/workspace/Dossier'
import { evidenceCount, maturity, money, nextAction, opportunity } from '@/features/command/metrics'
import { StageBadge } from './StageBadge'
import { companyStage, isArchived } from './model'

interface CompanyCardProps {
  company: Company
  canEdit: boolean
  /** Alta reciente: abre el expediente una vez al montarse. */
  autoOpen?: boolean
  onAutoOpened?: () => void
  onArchive: (id: string) => void
  onRestore: (id: string) => void
  onRemove: (id: string) => void
}

/**
 * Tarjeta de empresa. El trigger es la tarjeta misma; al abrirse se transforma en el expediente
 * (`Dossier`). MorphingDialog mantiene su propio estado de apertura: la URL no cambia, porque
 * navegar a otra vista desmontaría esta grilla y el diálogo con ella.
 */
export function CompanyCard({ company, canEdit, autoOpen = false, onAutoOpened, onArchive, onRestore, onRemove }: CompanyCardProps) {
  const triggerRef = useRef<HTMLButtonElement>(null)
  const archived = isArchived(company)
  const stage = companyStage(company)

  useEffect(() => {
    if (autoOpen) {
      triggerRef.current?.click()
      onAutoOpened?.()
    }
    // Solo al montar: el alta abre el expediente una vez.
  }, [])

  return (
    <article className="flex h-full flex-col gap-2" data-company-id={company.id}>
      <MorphingDialog>
        <MorphingDialogTrigger triggerRef={triggerRef} className="block w-full rounded-card text-left">
          <span className="surface block h-full rounded-card p-5">
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0">
                <span className="eyebrow block truncate">
                  {company.sector || 'Sin sector'} · {company.city || 'Sin ciudad'}
                </span>
                <span className="mt-1 block text-headline font-semibold text-ink">{company.name}</span>
              </span>
              <StageBadge stage={stage} />
            </span>

            <span className="mt-3 block text-body text-ink-2 line-clamp-2">
              {company.process || 'Proceso manual todavía no documentado.'}
            </span>

            <span className="mt-4 grid grid-cols-3 gap-2 text-caption">
              <span className="block">
                <b className="block font-mono tabular-nums text-ink">{maturity(company)}</b>
                <span className="text-ink-3">madurez digital</span>
              </span>
              <span className="block">
                <b className="block font-mono tabular-nums text-ink">{evidenceCount(company)}</b>
                <span className="text-ink-3">evidencias</span>
              </span>
              <span className="block">
                <b className="block font-mono tabular-nums text-ink">
                  {opportunity(company) ? money(opportunity(company)) : '—'}
                </b>
                <span className="text-ink-3">oportunidad/mes</span>
              </span>
            </span>

            <span className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-caption">
              <span className="text-ink-2">
                Responsable: <span className="text-ink">{company.owner || '—'}</span>
              </span>
              <span className="font-mono text-ink-2">Próximo contacto: {company.nextContact || 'Sin fecha'}</span>
            </span>
            <span className="mt-2 block text-caption text-ink-3">{nextAction(company)}</span>
          </span>
        </MorphingDialogTrigger>

        <MorphingDialogContainer>
          <MorphingDialogContent
            data-lenis-prevent
            className="material relative h-[90dvh] w-[min(1100px,100vw-32px)] overflow-y-auto rounded-card p-5"
          >
            <MorphingDialogClose className="top-4 right-4 z-10 rounded-control p-2 text-ink-2 hover:text-ink">×</MorphingDialogClose>
            <Dossier companyId={company.id} />
          </MorphingDialogContent>
        </MorphingDialogContainer>
      </MorphingDialog>

      {canEdit && (
        <div className="flex flex-wrap justify-end gap-2 px-1">
          {archived ? (
            <Button variant="secondary" size="sm" onClick={() => onRestore(company.id)} aria-label={`Restaurar ${company.name}`}>
              Restaurar
            </Button>
          ) : (
            <Button variant="ghost" size="sm" className="rounded-full border border-hairline" onClick={() => onArchive(company.id)} aria-label={`Archivar ${company.name}`}>
              Archivar
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full border border-hairline text-destructive hover:text-destructive"
            onClick={() => {
              if (window.confirm('¿Eliminar esta empresa? Se borra también del espacio sincronizado.')) onRemove(company.id)
            }}
            aria-label={`Eliminar ${company.name}`}
          >
            Eliminar
          </Button>
        </div>
      )}
    </article>
  )
}
