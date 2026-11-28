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
import { useAccess } from '@/lib/access'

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

        <div className="mt-4 flex flex-col gap-2">
          <Button
            onClick={() => choose('retry')}
            disabled={!canEdit || busy !== null}
            className="w-full"
          >
            Reintentar guardado
          </Button>
          <Button variant="secondary" onClick={() => choose('download')} disabled={busy !== null} className="w-full">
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
