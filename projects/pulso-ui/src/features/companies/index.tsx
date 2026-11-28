import { useEffect, useMemo, useState } from 'react'
import { useReducedMotion } from 'motion/react'
import { usePulso } from '@/data/store'
import { useAccess } from '@/lib/access'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { AnimatedGroup } from '@/components/motion-primitives/animated-group'
import { CompanyCard } from './CompanyCard'
import { CompanyForm } from './CompanyForm'
import { STAGE_FILTERS, filterCompanies, type StageFilter } from './model'

/** Evento que emite el encabezado del shell (src/app/views.tsx, SHELL_ACTION_EVENT). */
const SHELL_ACTION_EVENT = 'pulso:shell-action'

/** Cartera: búsqueda, filtro por etapa, archivadas y alta manual. Reemplaza `#companies-view`. */
export default function CompaniesView() {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const reduced = useReducedMotion()

  const [query, setQuery] = useState('')
  const [stage, setStage] = useState<StageFilter>('all')
  const [showArchived, setShowArchived] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [autoOpenId, setAutoOpenId] = useState<string | null>(null)

  const companies = state.portfolio.companies
  const visible = useMemo(
    () => filterCompanies(companies, { query, stage, showArchived }),
    [companies, query, stage, showArchived],
  )

  // El encabezado del shell dispara add-company como acción primaria.
  useEffect(() => {
    const onAction = (event: Event) => {
      const detail = (event as CustomEvent<{ action?: string }>).detail
      if (detail?.action === 'add-company' && canEdit) setFormOpen(true)
    }
    window.addEventListener(SHELL_ACTION_EVENT, onAction)
    return () => window.removeEventListener(SHELL_ACTION_EVENT, onAction)
  }, [canEdit])

  const created = (companyId: string) => {
    // Para que la empresa nueva quede a la vista, se limpian filtros y búsqueda.
    setQuery('')
    setStage('all')
    setShowArchived(false)
    setAutoOpenId(companyId)
  }

  const cards = visible.map((company) => (
    <CompanyCard
      key={company.id}
      company={company}
      canEdit={canEdit}
      autoOpen={company.id === autoOpenId}
      onAutoOpened={() => setAutoOpenId(null)}
      onArchive={(id) => dispatch({ type: 'company/archive', id })}
      onRestore={(id) => dispatch({ type: 'company/restore', id })}
      onRemove={(id) => dispatch({ type: 'company/remove', id })}
    />
  ))

  return (
    <div id="companies-view" className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Input
            id="company-search"
            type="search"
            aria-label="Buscar empresa, sector o ciudad"
            placeholder="Buscar empresa, sector o ciudad"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 rounded-full sm:w-64 md:h-9"
          />
          <Select value={stage} onValueChange={(value) => setStage(value as StageFilter)}>
            <SelectTrigger id="company-filter" aria-label="Filtrar por etapa" className="h-11 w-full rounded-full sm:w-52 md:h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              {STAGE_FILTERS.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex shrink-0 items-center gap-3 whitespace-nowrap px-1">
            <Switch id="company-show-archived" checked={showArchived} onCheckedChange={setShowArchived} />
            <Label htmlFor="company-show-archived" className="text-body text-ink-2">
              Ver archivadas
            </Label>
          </div>
        </div>
        {canEdit && (
          <Button id="add-company" className="h-11 self-start md:h-9" onClick={() => setFormOpen(true)}>
            Agregar empresa
          </Button>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="surface rounded-card p-6 text-body text-ink-2">No hay empresas con estos filtros.</div>
      ) : (
        <div id="company-grid">
          {reduced ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards}</div>
          ) : (
            <AnimatedGroup preset="blur-slide" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {cards}
            </AnimatedGroup>
          )}
        </div>
      )}

      <CompanyForm open={formOpen} onOpenChange={setFormOpen} onCreated={created} />
    </div>
  )
}
