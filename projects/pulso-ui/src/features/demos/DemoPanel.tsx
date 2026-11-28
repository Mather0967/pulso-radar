import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { usePulso } from '@/data/store'
import { LIMITS } from '@/data/workspace'
import type { Demo, DemoType } from '@/data/types'
import { useAccess } from '@/lib/access'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DEMO_TYPES, buildDemoDocument, demoTypeLabel } from './demoDocument'

/** Demo ilustrativa para una empresa: genera el documento y lo muestra en un iframe sandboxed. */
export function DemoPanel({ companyId }: { companyId: string }) {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const [type, setType] = useState<DemoType>('booking')
  const [goal, setGoal] = useState('')
  const [fullOpen, setFullOpen] = useState(false)

  const company = state.portfolio.companies.find((c) => c.id === companyId)
  const demo: Demo | undefined = state.portfolio.demos.find((d) => d.id === company?.demoId)

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canEdit) return
    if (!company) return toast('Agregá una empresa primero.')
    if (state.portfolio.demos.length >= LIMITS.demos) return toast('Límite de demos alcanzado. Exportá antes de archivar.')
    const trimmedGoal = goal.trim()
    const next: Demo = {
      id: crypto.randomUUID(),
      companyId: company.id,
      title: `${company.name} · ${demoTypeLabel(type)}`,
      type,
      goal: trimmedGoal,
      html: buildDemoDocument(company.name, type, trimmedGoal),
      createdAt: new Date().toISOString(),
    }
    dispatch({ type: 'demo/add', demo: next })
    toast('Demo generada con datos ficticios.')
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <section className="surface rounded-card p-5">
        <p className="eyebrow">DEMO LAB</p>
        <h2 className="text-title mt-1 text-foreground">Prototipo en minutos</h2>
        <form id="demo-form" className="mt-5 grid gap-4" onSubmit={onSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="demo-type">Tipo de demo</Label>
            <Select value={type} onValueChange={(v) => setType(v as DemoType)} disabled={!canEdit}>
              <SelectTrigger id="demo-type" className="min-h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEMO_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="demo-goal">Objetivo</Label>
            <Textarea
              id="demo-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              maxLength={1000}
              disabled={!canEdit}
              placeholder="Ej.: reducir mensajes repetidos y ordenar reservas"
            />
          </div>
          <Button type="submit" disabled={!canEdit || !company}>
            Generar demo pequeña
          </Button>
        </form>
        <p className="text-caption mt-4 text-ink-2">
          La demo es ilustrativa, usa datos ficticios y no se publica ni conecta a sistemas reales.
        </p>
      </section>

      <section className="surface rounded-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">VISTA PREVIA</p>
            <h2 id="demo-title" className="text-title mt-1 text-foreground">
              {demo?.title ?? 'Sin demo'}
            </h2>
          </div>
          <Button id="open-demo" variant="secondary" disabled={!demo} onClick={() => setFullOpen(true)}>
            Abrir en grande
          </Button>
        </div>
        <iframe
          id="demo-frame"
          title="Vista previa de la demo"
          sandbox="allow-scripts"
          srcDoc={demo?.html ?? ''}
          data-lenis-prevent
          className="mt-4 h-[420px] w-full rounded-control border border-hairline bg-white"
        />
      </section>

      <Dialog open={fullOpen} onOpenChange={setFullOpen}>
        <DialogContent id="demo-dialog" className="max-w-[min(96vw,1100px)]">
          <DialogTitle className="text-headline text-foreground">{demo?.title ?? 'Demo'}</DialogTitle>
          <div id="demo-full">
            {demo && (
              <iframe
                title="Demo ampliada"
                sandbox="allow-scripts"
                srcDoc={demo.html}
                data-lenis-prevent
                className="h-[70vh] w-full border-0"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
