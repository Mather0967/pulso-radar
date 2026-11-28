/**
 * Permiso de la sesión actual, leído de window.RIVECT.access (lo inyecta /auth/pulso-session.js).
 * Sin RIVECT (desarrollo local) se trata como editor, igual que hoy.
 */
export function useAccess(): { canEdit: boolean; access: 'viewer' | 'editor' } {
  const access: 'viewer' | 'editor' = !window.RIVECT || window.RIVECT.access === 'editor' ? 'editor' : 'viewer'
  return { canEdit: access === 'editor', access }
}
