import { useEffect } from 'react'
import { useRoute } from '@/app/routes'
import { SHELL_ACTION_EVENT, type ShellActionDetail } from '@/app/views'
import { CompanyPicker } from '@/features/companies/CompanyPicker'
import { EmptyState } from '@/components/ui/empty-state'
import { DemoPanel } from './DemoPanel'

export default function DemosView() {
  const { companyId, go } = useRoute()

  // La acción primaria de «Demo Lab» es crear laboratorio: se resuelve en la vista de laboratorios.
  useEffect(() => {
    const onAction = (e: Event) => {
      const detail = (e as CustomEvent<ShellActionDetail>).detail
      if (detail?.action === 'create-lab' && detail.view === 'demos') go('labs')
    }
    window.addEventListener(SHELL_ACTION_EVENT, onAction)
    return () => window.removeEventListener(SHELL_ACTION_EVENT, onAction)
  }, [go])

  return (
    <div className="flex flex-col gap-6">
      <CompanyPicker value={companyId} onChange={(id) => go('demos', id)} />
      {companyId ? (
        <DemoPanel companyId={companyId} />
      ) : (
        <EmptyState title="Elegí una empresa" description="La demo se genera para la empresa seleccionada." />
      )}
    </div>
  )
}
