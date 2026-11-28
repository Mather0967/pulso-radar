/** Clase para <select> nativo con el mismo alto táctil que Input (44 px en móvil, 36 px en escritorio). */
export const nativeFieldClass =
  'h-11 w-full rounded-control border border-hairline-strong bg-surface-1 px-3 text-body text-ink focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 md:h-9'

/** Análisis vacío para emitir informes cuando la empresa todavía no tiene síntesis. */
export const EMPTY_ANALYSIS = {
  problem: '',
  similarities: '',
  differences: '',
  hypothesis: '',
  missing: '',
  alternatives: '',
  next: '',
  caseIds: [] as string[],
}
