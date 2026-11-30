import { useEffect } from 'react'
import { FlaskConical } from 'lucide-react'
import { useRoute } from '@/app/routes'
import { SHELL_ACTION_EVENT, emitShellAction, type ShellActionDetail } from '@/app/views'
import { usePulso } from '@/data/store'
import { Button } from '@/components/ui/button'
import { CompanyBar } from '@/features/companies/CompanyBar'
import { isArchived } from '@/features/companies/model'
import { EmptyState } from '@/components/ui/empty-state'
import { DemoPanel } from './DemoPanel'

export default function DemosView() {
  const { companyId, go } = useRoute()
  const { state } = usePulso()
  const hasCompanies = state.portfolio.companies.some((c) => !isArchived(c))

  // La acción primaria de «Demo Lab» es crear laboratorio: se resuelve en la vista de laboratorios.
  useEffect(() => {
    const onAction = (e: Event) => {
      const detail = (e as CustomEvent<ShellActionDetail>).detail
      if (detail?.action === 'create-lab' && detail.view === 'demos') go('labs')
      if (detail?.action === 'add-company' && detail.view === 'demos') go('companies')
    }
    window.addEventListener(SHELL_ACTION_EVENT, onAction)
    return () => window.removeEventListener(SHELL_ACTION_EVENT, onAction)
  }, [go])

  return (
    <div className="flex flex-col gap-6">
      <CompanyBar view="demos" companyId={companyId} />
      {companyId ? (
        <DemoPanel companyId={companyId} />
      ) : hasCompanies ? (
        <EmptyState icon={<FlaskConical />} title="El demo se arma sobre el proceso de una empresa de tu cartera." />
      ) : (
        <EmptyState
          icon={<FlaskConical />}
          title="Todavía no hay empresas en tu cartera."
          action={<Button onClick={() => emitShellAction('add-company', 'demos')}>Agregar empresa</Button>}
        />
      )}
    </div>
  )
}
