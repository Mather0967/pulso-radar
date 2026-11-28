import type { Company, Demo } from '@/data/types'

// Reproduce src/app.mjs (renderDashboard, evidenceCount, maturity, opportunity, nextAction, money).
// Cuenta todas las empresas, incluidas las archivadas: así lo hace la vista vieja.

/** Formato de la app vieja: «USD 1.234», redondeado y con separador de miles es-UY. */
export function money(value: number): string {
  return 'USD ' + Math.round(Number(value) || 0).toLocaleString('es-UY')
}

/** Datos de contacto y huella digital que tiene la empresa (0 a 6). */
export function evidenceCount(company: Company | null | undefined): number {
  if (!company) return 0
  return [
    company.website,
    company.footprint?.instagram,
    company.footprint?.facebook,
    company.footprint?.linkedin,
    company.footprint?.maps,
    company.footprint?.notes,
  ].filter(Boolean).length
}

/** Madurez digital observada, 0 a 100. */
export function maturity(company: Company): number {
  return Math.min(
    100,
    evidenceCount(company) * 13 + (company.website ? 18 : 0) + (company.footprint?.notes ? 8 : 0),
  )
}

/** Oportunidad mensual estimada: el punto medio de la brecha calculada. */
export function opportunity(company: Company): number {
  if (!company.economics) return 0
  return company.economics.mid || 0
}

/** Próxima acción sugerida según lo que ya tiene la empresa. */
export function nextAction(company: Company): string {
  if (!company.footprint) return 'Completar huella digital'
  if (!company.economics) return 'Cuantificar la brecha'
  if (!company.demoId) return 'Generar una demo'
  return 'Validar supuestos en conversación'
}

/** Las 5 empresas con mayor oportunidad + evidencia (puntaje de la vista vieja). */
export function rankCompanies(companies: Company[], limit = 5): Company[] {
  return [...companies]
    .sort((a, b) => opportunity(b) + evidenceCount(b) * 35 - (opportunity(a) + evidenceCount(a) * 35))
    .slice(0, limit)
}

export interface CommandSummary {
  total: number // suma de oportunidades de toda la cartera
  companies: number
  ready: number // con al menos dos datos de contacto o huella
  demos: number
  ranked: Company[]
}

export function summarize(companies: Company[], demos: Demo[]): CommandSummary {
  return {
    total: companies.reduce((sum, c) => sum + opportunity(c), 0),
    companies: companies.length,
    ready: companies.filter((c) => evidenceCount(c) >= 2).length,
    demos: demos.length,
    ranked: rankCompanies(companies),
  }
}
