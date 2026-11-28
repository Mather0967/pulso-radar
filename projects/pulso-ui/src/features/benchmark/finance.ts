import { calculateScenarios, initialInputs, INPUT_FIELDS, SCENARIOS } from '@pulso-core/analysis-core.mjs'
import type { Company } from '@/data/types'

// Escenarios de src/analysis-client.mjs (finance). El cálculo vive en analysis-core: acá solo se tipa y se formatea.

export type InputKey =
  | 'hours'
  | 'hourCost'
  | 'missed'
  | 'ticket'
  | 'margin'
  | 'conversion'
  | 'cashShare'
  | 'recurring'
  | 'setup'
  | 'currentProfit'

/** Campos editables del modelo: [etiqueta, unidad], igual que INPUT_FIELDS de la vista vieja. */
export const INPUT_LABELS = INPUT_FIELDS as Record<InputKey, [string, string]>
export const INPUT_KEYS = Object.keys(INPUT_LABELS) as InputKey[]

export interface ScenarioAssumptionValue {
  id: string
  label: string
  reduction: number
  recovery: number
}

export interface CumulativePoint {
  month: number
  value: number | null
}

export interface ScenarioRow {
  id: string
  label: string
  reduction: number
  recovery: number
  hoursBefore: number | null
  hoursAfter: number | null
  hoursSaved: number | null
  capacityValue: number | null
  cashSavings: number | null
  contribution: number | null
  monthlyCost: number | null
  monthlyDelta: number | null
  profitBefore: number | null
  profitAfter: number | null
  paybackMonths: number | null
  cumulative: CumulativePoint[]
}

export interface Finance {
  inputs: Record<InputKey, number | null>
  assumptions: ScenarioAssumptionValue[]
  missing: InputKey[]
  scenarios: ScenarioRow[]
}

/** Escenarios de la empresa: lee aiScenario si existe, si no usa Planificación. Puede lanzar si los datos son inválidos. */
export function financeOf(company: Company): Finance {
  const inputs = company.aiScenario?.inputs || initialInputs(company)
  const assumptions = company.aiScenario?.assumptions || SCENARIOS
  return calculateScenarios(inputs, assumptions) as unknown as Finance
}

/** Mismo formato que la vista vieja: es-UY, hasta dos decimales. Los negativos se conservan. */
export function num(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'Pendiente'
  return Number(value).toLocaleString('es-UY', { maximumFractionDigits: 2 })
}

export function money(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'Pendiente'
  return 'USD ' + num(value)
}

/** Redondea a dos decimales sin perder el signo. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}
