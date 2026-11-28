export type Theme = 'dark' | 'light'

/** Misma clave que usaba la app vieja: el tema elegido sigue vigente al pasar de una UI a la otra. */
export const THEME_STORAGE_KEY = 'pulso-theme'

export function readTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

/** Guarda la elección y la aplica. Sin storage (ventana privada) el tema vale para esta carga. */
export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Sin storage: se aplica igual.
  }
  applyTheme(theme)
}

export function toggleTheme(): Theme {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark'
  saveTheme(next)
  return next
}

/** Aplica el tema guardado antes del primer render para evitar destello. */
export function initTheme(): void {
  applyTheme(readTheme())
}
