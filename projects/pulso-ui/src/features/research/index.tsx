import { useEffect, useMemo } from 'react'
import { usePulso } from '@/data/store'
import { useRoute } from '@/app/routes'
import { SHELL_ACTION_EVENT, type ShellActionDetail } from '@/app/views'
import { CompanyPicker } from '@/features/companies/CompanyPicker'
import { isArchived } from '@/features/companies/model'
import { ResearchPanel } from './ResearchPanel'

/** Investigación (`research`): huella digital e informe con IA para la empresa elegida. */
export default function ResearchView() {
  const { state } = usePulso()
  const { companyId, go } = useRoute()
  const companies = useMemo(() => state.portfolio.companies.filter((c) => !isArchived(c)), [state.portfolio.companies])
  const selected = companies.find((c) => c.id === companyId) ?? companies[0] ?? null

  // «Abrir expediente» del encabezado abre la empresa elegida en su expediente.
  useEffect(() => {
    const onAction = (event: Event) => {
      const detail = (event as CustomEvent<ShellActionDetail>).detail
      if (detail?.view !== 'research' || detail.action !== 'open-dossier' || !selected) return
      go('workspace', selected.id)
    }
    window.addEventListener(SHELL_ACTION_EVENT, onAction)
    return () => window.removeEventListener(SHELL_ACTION_EVENT, onAction)
  }, [selected, go])

  return (
    <div id="research-view" className="space-y-6">
      {selected ? (
        <>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <p className="text-caption text-[#8AA2B0]">Presencia pública, referencias internacionales y una comparación que se puede revisar.</p>
            <CompanyPicker value={selected.id} onChange={(id) => go('research', id)} />
          </div>
          <ResearchPanel key={selected.id} companyId={selected.id} />
        </>
      ) : (
        <div className="surface rounded-card p-5 text-body text-[#8AA2B0]">
          Agregá una empresa para investigar su presencia pública y preparar escenarios.
        </div>
      )}
    </div>
  )
}
