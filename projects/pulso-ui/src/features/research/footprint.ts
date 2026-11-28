import type { Company } from '@/data/types'

// Huella digital de src/app.mjs (renderFootprint). El puntaje (maturity) ya vive en features/command/metrics.

export interface FootprintChannel {
  label: string
  url: string
}

export interface FootprintSummary {
  channels: FootprintChannel[]
  gaps: string[]
  hypothesis: string
}

/** Canales aportados y vacíos observados. Un vacío no implica ausencia real. */
export function footprintSummary(company: Company): FootprintSummary {
  const fp = company.footprint
  const channels = [
    ['Sitio', company.website],
    ['Instagram', fp?.instagram],
    ['Facebook', fp?.facebook],
    ['LinkedIn', fp?.linkedin],
    ['Google Maps', fp?.maps],
  ]
    .filter(([, url]) => Boolean(url))
    .map(([label, url]) => ({ label: String(label), url: String(url) }))

  const gaps: string[] = []
  if (!company.website) gaps.push('sitio propio')
  if (!fp?.maps) gaps.push('ficha de ubicación/reseñas')
  if (!fp?.instagram && !fp?.facebook) gaps.push('canal social visible')

  const hypothesis = `La presencia observada sugiere investigar ${
    gaps.length ? gaps.join(', ') : 'la conexión entre sus canales y la operación interna'
  }. No sabemos si la empresa ya automatiza procesos fuera de lo visible.`

  return { channels, gaps, hypothesis }
}
