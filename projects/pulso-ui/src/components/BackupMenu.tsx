import { useRef } from 'react'
import { Archive } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { BACKUP_FULL_NAME, downloadBlob, exportCompleteBackup } from '@/data/backup'
import { usePulso } from '@/data/store'
import { useAccess } from '@/lib/access'

/** Respaldo completo del espacio: exportar siempre; restaurar sólo con permiso de edición. */
export function BackupMenu() {
  const { state, importBackup } = usePulso()
  const { canEdit } = useAccess()
  const fileRef = useRef<HTMLInputElement>(null)

  async function onFile(file: File | undefined) {
    if (!file) return
    try {
      await importBackup(file)
      toast.success('Respaldo revisado. Si confirmaste, el espacio quedó restaurado.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo leer el respaldo.')
    } finally {
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button id="backup-menu" variant="ghost" size="icon" aria-label="Respaldo" className="size-11 md:size-9">
            <Archive aria-hidden="true" className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Respaldo del espacio</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem id="export-backup" onSelect={() => downloadBlob(BACKUP_FULL_NAME, exportCompleteBackup(state))}>
            Exportar respaldo completo
          </DropdownMenuItem>
          {canEdit ? (
            <DropdownMenuItem id="import-backup" onSelect={() => fileRef.current?.click()}>
              Restaurar respaldo…
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => void onFile(event.target.files?.[0])}
      />
    </>
  )
}
