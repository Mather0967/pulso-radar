import { useEffect, useRef, useState } from 'react'
import { EmptyState } from '@/components/ui/empty-state'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ShimmerSkeleton } from '@/components/unlumen/shimmer-skeleton'
import { StageBadge } from '@/features/companies/StageBadge'
import { ResearchPanel } from '@/features/research/ResearchPanel'
import { BenchmarkPanel } from '@/features/benchmark/BenchmarkPanel'
import { DemoPanel } from '@/features/demos/DemoPanel'
import { usePulso } from '@/data/store'
import { STAGES } from '@/data/workspace'
import type { Company, Stage } from '@/data/types'
import { useAccess } from '@/lib/access'
import { SHELL_ACTION_EVENT, type ShellActionDetail } from '@/app/views'
import { AnalysisPanel } from './AnalysisPanel'
import { PilotPanel } from './PilotPanel'
import { RecordsPanel } from './RecordsPanel'
import { ReportsPanel } from './ReportsPanel'
import { TasksPanel } from './TasksPanel'

// La versión de informe elegida persiste por empresa en la sesión; si el storage falla, se usa la última.
const pickKey = (companyId: string) => `pulso.report-version.${companyId}`
function readPick(companyId: string): string | undefined {
  try {
    return sessionStorage.getItem(pickKey(companyId)) ?? undefined
  } catch {
    return undefined
  }
}
function writePick(companyId: string, id: string) {
  try {
    sessionStorage.setItem(pickKey(companyId), id)
  } catch {
    /* sin storage: queda en memoria */
  }
}

/** Expediente de una empresa: cabecera y pestañas. El título de página lo pone el shell. */
export function Dossier({ companyId }: { companyId: string }) {
  const { state, sync } = usePulso()
  const { canEdit } = useAccess()
  const company = state.portfolio.companies.find((c) => c.id === companyId)
  // Versión de informe elegida, por empresa: al cambiar de empresa vuelve a la última.
  const [reportPick, setReportPick] = useState<{ companyId: string; id: string } | null>(null)
  const reportId = reportPick?.companyId === companyId ? reportPick.id : readPick(companyId)
  const pickReport = (id: string) => {
    writePick(companyId, id)
    setReportPick({ companyId, id })
  }

  if (!company) {
    return sync.status === 'idle' ? (
      <DossierSkeleton />
    ) : (
      <EmptyState title="Empresa no encontrada" description="Puede haberse borrado. Elegí otra empresa." />
    )
  }

  return (
    <div id="workspace-view" className="flex flex-col gap-6">
      <DossierHeader key={company.id} company={company} canEdit={canEdit} />

      <Tabs defaultValue="evidence" className="flex flex-col gap-6">
        <TabsList indicatorId="dossier-tabs" className="max-w-full flex-wrap justify-start overflow-x-auto">
          <TabsTrigger value="evidence">Evidencia</TabsTrigger>
          <TabsTrigger value="cases">Casos</TabsTrigger>
          <TabsTrigger value="analysis">Análisis</TabsTrigger>
          <TabsTrigger value="research">Investigación</TabsTrigger>
          <TabsTrigger value="benchmark">Benchmark</TabsTrigger>
          <TabsTrigger value="demo">Demo</TabsTrigger>
          <TabsTrigger value="tasks">Tareas</TabsTrigger>
          <TabsTrigger value="reports">Informes</TabsTrigger>
        </TabsList>

        <TabsContent value="evidence">
          <RecordsPanel companyId={company.id} kind="evidence" />
        </TabsContent>
        <TabsContent value="cases">
          <RecordsPanel companyId={company.id} kind="case" />
        </TabsContent>
        <TabsContent value="analysis" className="flex flex-col gap-6">
          <AnalysisPanel key={company.id} companyId={company.id} />
          <PilotPanel key={company.id} companyId={company.id} reportId={reportId} onSelectReport={pickReport} />
        </TabsContent>
        <TabsContent value="research">
          <ResearchPanel companyId={company.id} />
        </TabsContent>
        <TabsContent value="benchmark">
          <BenchmarkPanel companyId={company.id} />
        </TabsContent>
        <TabsContent value="demo">
          <DemoPanel companyId={company.id} />
        </TabsContent>
        <TabsContent value="tasks">
          <TasksPanel />
        </TabsContent>
        <TabsContent value="reports">
          <ReportsPanel company={company} reportId={reportId} onSelectReport={pickReport} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

function DossierHeader({ company, canEdit }: { company: Company; canEdit: boolean }) {
  const { dispatch } = usePulso()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [owner, setOwner] = useState(company.owner ?? '')

  // Acción primaria del shell para esta vista: el foco vuelve al nombre de la empresa.
  useEffect(() => {
    const onAction = (e: Event) => {
      const detail = (e as CustomEvent<ShellActionDetail>).detail
      if (detail?.action === 'open-dossier' && detail.view === 'workspace') headingRef.current?.focus()
    }
    window.addEventListener(SHELL_ACTION_EVENT, onAction)
    return () => window.removeEventListener(SHELL_ACTION_EVENT, onAction)
  }, [])

  const stage = company.pipeline ?? 'Detectada'
  const archived = company.pipeline === 'Archivada'

  return (
    <header className="surface flex flex-col gap-5 rounded-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="text-title text-ink outline-none">
          {company.name}
        </h2>
        <StageBadge stage={stage} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="dossier-stage">Etapa</Label>
          <Select
            value={stage}
            disabled={!canEdit}
            onValueChange={(value) => dispatch({ type: 'company/stage', id: company.id, stage: value as Stage })}
          >
            <SelectTrigger id="dossier-stage" className="w-full rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAGES.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dossier-owner">Responsable</Label>
          <Input
            id="dossier-owner"
            value={owner}
            disabled={!canEdit}
            maxLength={120}
            onChange={(e) => setOwner(e.target.value)}
            onBlur={() => {
              if (owner.trim() !== (company.owner ?? '')) dispatch({ type: 'company/owner', id: company.id, owner: owner.trim() })
            }}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="dossier-next-contact">Próximo contacto</Label>
          <Input
            id="dossier-next-contact"
            type="date"
            value={company.nextContact ?? ''}
            disabled={!canEdit}
            onChange={(e) => dispatch({ type: 'company/nextContact', id: company.id, date: e.target.value })}
          />
        </div>

        <div className="flex flex-col justify-end gap-2">
          <Button
            variant="outline"
            disabled={!canEdit}
            onClick={() => dispatch(archived ? { type: 'company/restore', id: company.id } : { type: 'company/archive', id: company.id })}
          >
            {archived ? 'Restaurar' : 'Archivar'}
          </Button>
        </div>
      </div>
    </header>
  )
}

function DossierSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <ShimmerSkeleton aria-label="Cargando expediente" rounded="lg" className="h-24 w-full" />
      <ShimmerSkeleton aria-label="Cargando pestañas" rounded="full" className="h-10 w-2/3" />
      <ShimmerSkeleton aria-label="Cargando contenido" rounded="lg" className="h-48 w-full" />
    </div>
  )
}
