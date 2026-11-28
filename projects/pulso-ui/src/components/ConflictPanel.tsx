import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { usePulso } from '@/data/store'
import type { Workspace } from '@/data/types'
import { useAccess } from '@/lib/access'

function summary(ws: Workspace | undefined) {
  if (!ws) return null
  const p = ws.portfolio
  return [
    ['Empresas', p.companies.length],
    ['Tareas', p.tasks?.length ?? 0],
    ['Laboratorios', p.labs?.length ?? 0],
    ['Evidencias', ws.evidence.evidence.length],
    ['Casos', ws.evidence.cases.length],
  ] as const
}

type Choice = 'retry' | 'download' | 'server'

/**
 * Conflicto de guardado: otra pestaña o dispositivo cambió el mismo espacio.
 * El diálogo no se cierra solo: nada se sobrescribe ni se descarta sin que la persona elija.
 */
export function ConflictPanel() {
  const { sync, resolveConflict } = usePulso()
  const { canEdit } = useAccess()
  const [busy, setBusy] = useState<Choice | null>(null)
  const open = sync.status === 'conflict'

  async function choose(choice: Choice) {
    setBusy(choice)
    try {
      await resolveConflict(choice)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo resolver el conflicto.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Dialog open={open}>
      <DialogContent
        hideClose
        className="max-w-md"
        // El foco inicial va a la opción segura (descargar), no a la que sobrescribe el servidor.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          document.getElementById('conflict-download')?.focus()
        }}
        onEscapeKeyDown={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <p className="eyebrow">TU ESPACIO</p>
          <DialogTitle>Guardado y recuperación</DialogTitle>
          <DialogDescription>
            {sync.message || 'Hay cambios distintos en el servidor y en esta pestaña. Elegí cómo seguir.'}
          </DialogDescription>
        </DialogHeader>

        {sync.local && sync.remote ? (
          <table id="conflict-compare" className="mt-2 w-full text-left text-caption">
            <thead>
              <tr className="text-ink-3">
                <th scope="col" className="py-1 font-medium">Contenido</th>
                <th scope="col" className="py-1 font-medium">Esta pestaña</th>
                <th scope="col" className="py-1 font-medium">Servidor</th>
              </tr>
            </thead>
            <tbody>
              {summary(sync.local)!.map(([label, local], index) => {
                const remote = summary(sync.remote)![index][1]
                return (
                  <tr key={label} className="border-t border-hairline">
                    <th scope="row" className="py-1.5 font-normal text-ink-2">{label}</th>
                    <td className="py-1.5 tabular-nums text-ink">{local}</td>
                    <td className={`py-1.5 tabular-nums ${local === remote ? 'text-ink' : 'font-semibold text-ink'}`}>{remote}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : null}

        <div className="mt-4 flex flex-col gap-2">
          <Button
            onClick={() => choose('retry')}
            disabled={!canEdit || busy !== null}
            className="w-full"
          >
            Reintentar guardado
          </Button>
          <Button id="conflict-download" variant="secondary" onClick={() => choose('download')} disabled={busy !== null} className="w-full">
            Descargar respaldo local
          </Button>
          <Button variant="secondary" onClick={() => choose('server')} disabled={busy !== null} className="w-full">
            Cargar versión del servidor
          </Button>
        </div>

        <p className="mt-4 text-caption text-ink-3">
          Los datos se guardan en el espacio compartido de Pulso. Las claves de IA permanecen sólo en memoria.
        </p>
      </DialogContent>
    </Dialog>
  )
}
