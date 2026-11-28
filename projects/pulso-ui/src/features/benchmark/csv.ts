import type { Finance } from './finance'

// Misma neutralización que labCSV (src/lab.mjs): una celda que empieza por = + @ - o tabulación/retorno
// se prefija con apóstrofo para que la planilla no la ejecute como fórmula. Los números reales (incluidos
// los negativos) se escriben tal cual: un negativo no es una fórmula y debe conservarse.
const NUMERIC = /^-?\d+(\.\d+)?$/
const FORMULA_START = /^[=+\-@\t\r]/

export function csvCell(value: unknown): string {
  let text: string
  if (typeof value === 'number') {
    text = Number.isFinite(value) ? String(value) : ''
  } else if (value === null || value === undefined) {
    text = ''
  } else {
    text = String(value)
    if (FORMULA_START.test(text) && !NUMERIC.test(text)) text = "'" + text
  }
  return '"' + text.replaceAll('"', '""') + '"'
}

const HEADER = [
  'empresa',
  'escenario',
  'moneda',
  'periodo',
  'horas_antes',
  'horas_despues',
  'horas_liberadas',
  'capacidad_valor_no_efectivo',
  'ahorro_efectivo',
  'contribucion_adicional',
  'costo_mensual',
  'cambio_operativo_mensual',
  'resultado_antes',
  'resultado_despues',
  'recuperacion_meses',
  'estado',
]

/** CSV de escenarios: una fila por escenario, con BOM y CRLF como labCSV. */
export function scenarioCSV(finance: Finance, companyName: string): string {
  const rows: unknown[][] = [HEADER]
  for (const s of finance.scenarios) {
    rows.push([
      companyName,
      s.label,
      'USD',
      'mes',
      s.hoursBefore,
      s.hoursAfter,
      s.hoursSaved,
      s.capacityValue,
      s.cashSavings,
      s.contribution,
      s.monthlyCost,
      s.monthlyDelta,
      s.profitBefore,
      s.profitAfter,
      s.paybackMonths,
      'supuestos_no_validados',
    ])
  }
  return '﻿' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
}
