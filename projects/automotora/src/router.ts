import { useSyncExternalStore } from 'react';

/** Rutas por hash (#/stock): recargar nunca depende de reglas de reescritura del servidor. */
const read = () => {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { path: path || '/', query: new URLSearchParams(qs), raw };
};
let current = read();
const subs = new Set<() => void>();
window.addEventListener('hashchange', () => { current = read(); subs.forEach((s) => s()); });

export const useRoute = () => useSyncExternalStore((s) => { subs.add(s); return () => subs.delete(s); }, () => current);
export const go = (to: string) => { location.hash = to.startsWith('#') ? to : '#' + to; };

/** Vehículo abierto en la ficha lateral (uno a la vez). */
let sheet: string | null = null;
const sheetSubs = new Set<() => void>();
export const openVehicle = (id: string | null) => { sheet = id; sheetSubs.forEach((s) => s()); };
export const useSheet = () => useSyncExternalStore((s) => { sheetSubs.add(s); return () => sheetSubs.delete(s); }, () => sheet);
