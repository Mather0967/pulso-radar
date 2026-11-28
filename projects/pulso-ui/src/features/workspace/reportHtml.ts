import { sourceUrl } from '@pulso-core/evidence.mjs'
import type { EvidenceRecord, Report } from '@/data/types'

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c)
}

function itemHtml(r: EvidenceRecord): string {
  const url = sourceUrl(r.source)
  const link = url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Consultar fuente ↗</a>` : `<span>${escapeHtml(r.source)}</span>`
  return `<article class="evidence-card"><h3>${escapeHtml(r.title)}</h3><p class="original-text">${escapeHtml(r.body)}</p><p>${escapeHtml(r.date)} · ${escapeHtml(r.type)} · ${r.reviewed ? 'Revisado' : 'Pendiente'}</p>${link}${r.conditions ? `<p>Condiciones: ${escapeHtml(r.conditions)}</p>` : ''}</article>`
}

const SECTIONS: [keyof Report['analysis'], string][] = [
  ['similarities', 'Similitudes'],
  ['differences', 'Diferencias y límites'],
  ['hypothesis', 'Hipótesis de mejora'],
  ['alternatives', 'Alternativas'],
  ['missing', 'Preguntas y datos faltantes'],
  ['next', 'Siguiente acción'],
]

/** Versión descargable del informe (misma estructura que reportHTML de src/workspace.mjs). Todo el texto se escapa. */
export function reportToHtml(r: Report): string {
  const body = `<article class="report-paper"><p class="eyebrow">PULSO / RIVECT · ${escapeHtml(new Date(r.createdAt).toLocaleString('es-UY'))}</p><h1>${escapeHtml(r.companyName)}</h1><p class="chip neutral">${r.ready ? 'Preparado para revisión en reunión' : 'Borrador · evidencia incompleta'}</p>${
    r.missing.length ? `<div class="notice"><b>Faltantes y límites</b><ul>${r.missing.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul></div>` : ''
  }<h2>Problema</h2><p>${escapeHtml(r.analysis.problem || 'No documentado.')}</p><h2>Evidencia local revisada</h2>${r.facts.map(itemHtml).join('') || '<p>Sin hechos locales revisados.</p>'}<h2>Hipótesis y registros pendientes</h2>${r.hypotheses.map(itemHtml).join('') || '<p>Sin registros adicionales.</p>'}<h2>Casos internacionales</h2>${r.cases.map(itemHtml).join('') || '<p>Sin casos vinculados.</p>'}${SECTIONS.map(
    ([key, label]) => `<h2>${label}</h2><p class="original-text">${escapeHtml(r.analysis[key] || 'Pendiente de documentar.')}</p>`,
  ).join('')}<p class="small">Informe interno para preparar una conversación. Los casos comparables no demuestran demanda local. Revisar con el equipo antes de usarlo.</p></article>`

  return `<!doctype html><html lang="es"><meta charset="utf-8"><title>Informe Pulso</title><style>body{font:16px/1.6 Georgia,serif;max-width:850px;margin:48px auto;padding:24px;color:#27211d}h1,h2,h3{color:#88441f}.notice{border-left:3px solid #bd642b;padding:12px}article{margin:24px 0}a{color:#88441f}p{white-space:pre-wrap}@media print{body{margin:0}}</style>${body}</html>`
}

/** Descarga un archivo desde el navegador con un Blob temporal. */
export function downloadFile(name: string, data: string, type: string): void {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
