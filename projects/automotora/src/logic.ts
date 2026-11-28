import type { State, Vehicle } from './types';

/** Cuota fija (sistema francés). Tasa anual nominal en %. */
export function installment(principal: number, annualRate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  const r = annualRate / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

/**
 * Oferta de toma para un usado: valor de mercado menos el margen de reventa, menos la preparación estimada
 * según el estado (1 a 5) y un ajuste por kilometraje por encima de 15.000 km/año. Redondeada a U$S 100.
 */
export function tradeInOffer(marketUSD: number, year: number, km: number, state: number, currentYear = 2026): number {
  const age = Math.max(1, currentYear - year);
  const extraKm = Math.max(0, km - age * 15000);
  const prep = [0, 2200, 1400, 800, 450, 250][Math.min(5, Math.max(1, Math.round(state)))];
  const raw = marketUSD * 0.88 - prep - extraKm * 0.02;
  return Math.max(0, Math.round(raw / 100) * 100);
}

export const margin = (v: Vehicle) => v.priceUSD - v.costUSD - v.prepUSD;

/** Precio sugerido para mover una unidad quieta: baja 4 % sin dejar menos de U$S 1.000 de margen. */
export function suggestedPrice(v: Vehicle): number {
  const floor = v.costUSD + v.prepUSD + 1000;
  return Math.max(floor, Math.round((v.priceUSD * 0.96) / 100) * 100);
}

export const stale = (s: State) => s.vehicles.filter((v) => v.status === 'disponible' && v.daysInStock >= 60);
export const unanswered = (s: State) => s.leads.filter((l) => l.stage === 'nuevo' && l.lastContactMin === null);
