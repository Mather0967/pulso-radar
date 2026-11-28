import type { CSSProperties } from 'react';

/** Avatar con iniciales sobre superficie media, crema y sin aro. */
export const AVATAR_STYLE: CSSProperties = {
  background: '#11222C',
  color: '#F7F5EF',
  border: '1px solid rgba(247,245,239,.14)',
};

/** Avatar de administradores: igual, con aro mandarina de 1 px. */
export const AVATAR_ADMIN_STYLE: CSSProperties = {
  background: '#11222C',
  color: '#F7F5EF',
  border: '1px solid rgba(255,118,46,.55)',
};

/** Entrada escalonada: 60 ms por fila, como máximo 12 pasos. */
export function staggerStyle(index: number): CSSProperties {
  return { '--d': `${Math.min(index, 11) * 0.06}s` } as CSSProperties;
}
