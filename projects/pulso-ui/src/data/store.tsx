import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { reduce, type Action } from './workspace'
import { KEYS, SyncEngine, readLocalWorkspace } from './sync'
import { downloadBlob, exportBackup as toBackupBlob, exportCompleteBackup, BACKUP_FULL_NAME, readBackupFile } from './backup'
import type { SyncState, Workspace } from './types'

export type { Action } from './workspace'

export interface PulsoValue {
  state: Workspace
  dispatch: (action: Action) => void
  sync: SyncState
  resolveConflict: (choice: 'download' | 'retry' | 'server') => Promise<void>
  /** Respaldo V1 (pulso-respaldo-v1.json) del estado actual. */
  exportBackup: () => Blob
  /** Importa un respaldo V1 o completo, con la misma confirmación que la app vieja. */
  importBackup: (file: File) => Promise<void>
}

const PulsoContext = createContext<PulsoValue | null>(null)

export function PulsoStoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatchAction] = useReducer(reduce, undefined, () => readLocalWorkspace().workspace)
  const [sync, setSync] = useState<SyncState>({ status: 'idle' })
  const engineRef = useRef<SyncEngine | null>(null)

  useEffect(() => {
    const engine = new SyncEngine({
      onState: setSync,
      onWorkspace: (workspace) => dispatchAction({ type: 'workspace/replace', workspace }),
      confirm: (message) => window.confirm(message),
    })
    engineRef.current = engine

    const onStorage = (e: StorageEvent) => {
      if (e.key && (Object.values(KEYS) as string[]).includes(e.key)) engine.onExternalChange()
    }
    const onOnline = () => void engine.onOnline()
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (engine.hasPending()) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('online', onOnline)
    window.addEventListener('beforeunload', onBeforeUnload)
    void engine.start()

    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('beforeunload', onBeforeUnload)
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  // Cada cambio de estado se guarda en el navegador y programa la subida.
  useEffect(() => {
    engineRef.current?.noteLocalChange(state)
  }, [state])

  const dispatch = useCallback((action: Action) => dispatchAction(action), [])

  const resolveConflict = useCallback(async (choice: 'download' | 'retry' | 'server') => {
    const engine = engineRef.current
    if (!engine) return
    if (choice === 'download') {
      downloadBlob(BACKUP_FULL_NAME, exportCompleteBackup(engine.snapshot()))
      return
    }
    await engine.resolveConflict(choice)
  }, [])

  const exportBackup = useCallback(() => toBackupBlob(state), [state])

  const importBackup = useCallback(async (file: File) => {
    const parsed = await readBackupFile(file)
    if (parsed.kind === 'v2') {
      if (!window.confirm('¿Restaurar el espacio completo? Esto reemplaza empresas, tareas, laboratorios y evidencia local.')) return
      dispatchAction({ type: 'workspace/replace', workspace: parsed.workspace })
      return
    }
    if (!window.confirm('Se reemplazarán los expedientes y empresas locales por este respaldo. Exportá primero si querés conservarlos.')) return
    dispatchAction({ type: 'workspace/importV1', evidence: parsed.evidence, companies: parsed.companies })
  }, [])

  const value = useMemo<PulsoValue>(
    () => ({ state, dispatch, sync, resolveConflict, exportBackup, importBackup }),
    [state, dispatch, sync, resolveConflict, exportBackup, importBackup],
  )

  return <PulsoContext.Provider value={value}>{children}</PulsoContext.Provider>
}

export function usePulso(): PulsoValue {
  const value = useContext(PulsoContext)
  if (!value) throw new Error('usePulso debe usarse dentro de PulsoStoreProvider')
  return value
}
