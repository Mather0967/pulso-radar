import { useRoute, type View } from '@/app/routes'
import { Button } from '@/components/ui/button'
import { CompanyPicker } from './CompanyPicker'

/** Barra de empresa unificada: elige la empresa de la vista y navega con la ruta. */
export function CompanyBar({ view, companyId, allowAll }: { view: View; companyId: string | null; allowAll?: boolean }) {
  const { go } = useRoute()
  return (
    <div className="surface rounded-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <p className="eyebrow">EMPRESA</p>
      <div className="min-w-0 sm:flex-1">
        <CompanyPicker value={companyId} onChange={(id) => go(view, id)} />
      </div>
      {allowAll && (
        <Button type="button" variant="ghost" className="min-h-11 self-start sm:self-auto" disabled={!companyId} onClick={() => go(view, null)}>
          Ver todas
        </Button>
      )}
    </div>
  )
}
