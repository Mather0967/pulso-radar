import { useEffect } from 'react'
import { useRoute } from '@/app/routes'
import { SHELL_ACTION_EVENT, type ShellActionDetail } from '@/app/views'
import { EmptyState } from '@/components/ui/empty-state'
import { CompanyPicker } from '@/features/companies/CompanyPicker'
import { Dossier } from './Dossier'

export default function WorkspaceView() {
  const { companyId, go } = useRoute()

  // «Agregar empresa» (acción primaria de esta vista) lleva a Empresas, donde se da de alta.
  useEffect(() => {
    const onAction = (e: Event) => {
      const detail = (e as CustomEvent<ShellActionDetail>).detail
      if (detail?.action === 'add-company' && detail.view === 'workspace') go('companies')
    }
    window.addEventListener(SHELL_ACTION_EVENT, onAction)
    return () => window.removeEventListener(SHELL_ACTION_EVENT, onAction)
  }, [go])

  return (
    <div className="flex flex-col gap-6">
      <CompanyPicker value={companyId} onChange={(id) => go('workspace', id)} />
      {companyId ? (
        <Dossier companyId={companyId} />
      ) : (
        <EmptyState title="Elegí una empresa" description="El expediente reúne evidencia, investigación, demo y tareas de una empresa." />
      )}
    </div>
  )
}
