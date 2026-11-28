import { useCallback, useMemo, useSyncExternalStore } from 'react'

export type View =
  | 'command'
  | 'companies'
  | 'workspace'
  | 'radar'
  | 'research'
  | 'benchmark'
  | 'demos'
  | 'agent'
  | 'labs'

export const VIEWS: readonly View[] = [
  'command',
  'companies',
  'workspace',
  'radar',
  'research',
  'benchmark',
  'demos',
  'agent',
  'labs',
]

export type Route = { view: View; companyId: string | null }

const VIEW_SET: ReadonlySet<string> = new Set(VIEWS)

/** `#/<view>` o `#/<view>/<companyId>`. Hash vacío o desconocido → Inicio. */
export function parseHash(hash: string): Route {
  const [rawView = '', rawId = ''] = hash.replace(/^#\/?/, '').split('/')
  if (!VIEW_SET.has(rawView)) return { view: 'command', companyId: null }
  let companyId: string | null = null
  try {
    companyId = decodeURIComponent(rawId) || null
  } catch {
    companyId = null
  }
  return { view: rawView as View, companyId }
}

export function buildHash(view: View, companyId: string | null = null): string {
  return companyId ? `#/${view}/${encodeURIComponent(companyId)}` : `#/${view}`
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

function readHash(): string {
  return window.location.hash
}

export function useRoute(): { view: View; companyId: string | null; go: (view: View, companyId?: string | null) => void } {
  const hash = useSyncExternalStore(subscribe, readHash, () => '')
  const { view, companyId } = useMemo(() => parseHash(hash), [hash])
  const go = useCallback((next: View, nextCompanyId: string | null = null) => {
    const target = buildHash(next, nextCompanyId)
    if (window.location.hash !== target) window.location.hash = target
  }, [])
  return { view, companyId, go }
}
