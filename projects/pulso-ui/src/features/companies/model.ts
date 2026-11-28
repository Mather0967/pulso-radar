import type { Company } from '@/data/types'

/** Estados del filtro de la app vieja (app.mjs `stage(c)`). «Archivada» se ve con el toggle, no con el filtro. */
export const STAGE_FILTERS = ['Detectada', 'Investigando', 'Diagnosticada', 'Demo lista'] as const
export type StageFilter = 'all' | (typeof STAGE_FILTERS)[number]

export const ARCHIVED = 'Archivada'

export function isArchived(company: Company): boolean {
  return company.pipeline === ARCHIVED
}

/** Misma derivación que `stage(c)` de src/app.mjs; las archivadas muestran «Archivada». */
export function companyStage(company: Company): string {
  if (isArchived(company)) return ARCHIVED
  if (company.demoId) return 'Demo lista'
  if (company.economics) return 'Diagnosticada'
  if (company.footprint) return 'Investigando'
  return 'Detectada'
}

/** Búsqueda de la app vieja: nombre, sector y ciudad, sin distinguir mayúsculas. */
export function matchesQuery(company: Company, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [company.name, company.sector, company.city].join(' ').toLowerCase().includes(needle)
}

export interface CompanyFilters {
  query: string
  stage: StageFilter
  showArchived: boolean
}

/** Con «Ver archivadas» la grilla muestra solo archivadas; si no, solo las activas. */
export function filterCompanies(companies: Company[], { query, stage, showArchived }: CompanyFilters): Company[] {
  return companies.filter((company) => {
    if (isArchived(company) !== showArchived) return false
    if (stage !== 'all' && companyStage(company) !== stage) return false
    return matchesQuery(company, query)
  })
}

/** Igual que safeUrl de src/app.mjs: solo http(s); lo demás se guarda vacío. */
export function safeUrl(value: string): string {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}
