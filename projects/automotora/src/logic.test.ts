import { describe, expect, it } from 'vitest';
import { seed, SPOTS } from './data';
import { installment, suggestedPrice, tradeInOffer } from './logic';

describe('escenario inicial', () => {
  const s = seed();
  it('cada auto ocupa un lugar existente y ninguno se repite', () => {
    const all = new Set(Object.values(SPOTS).flat() as string[]);
    const used = s.vehicles.map((v) => v.spot);
    used.forEach((sp) => expect(all.has(sp)).toBe(true));
    expect(new Set(used).size).toBe(used.length);
  });
  it('consultas, pruebas, conversaciones y tasaciones apuntan a datos que existen', () => {
    const vid = new Set(s.vehicles.map((v) => v.id)), lid = new Set(s.leads.map((l) => l.id));
    s.leads.forEach((l) => expect(vid.has(l.vehicleId)).toBe(true));
    s.drives.forEach((d) => { expect(lid.has(d.leadId)).toBe(true); expect(vid.has(d.vehicleId)).toBe(true); });
    s.conversations.forEach((c) => c.leadId && expect(lid.has(c.leadId)).toBe(true));
    s.appraisals.forEach((a) => a.leadId && expect(lid.has(a.leadId)).toBe(true));
  });
  it('los 0 km están en el showroom', () => {
    s.vehicles.filter((v) => v.km === 0).forEach((v) => expect(SPOTS.showroom as readonly string[]).toContain(v.spot));
  });
});

describe('cálculos', () => {
  it('cuota francesa', () => {
    expect(installment(12000, 0, 12)).toBe(1000);
    expect(installment(10000, 12, 12)).toBeCloseTo(888.49, 1);
  });
  it('la oferta de toma baja con peor estado y más kilómetros', () => {
    const base = tradeInOffer(13200, 2019, 72000, 4);
    expect(tradeInOffer(13200, 2019, 72000, 2)).toBeLessThan(base);
    expect(tradeInOffer(13200, 2019, 150000, 4)).toBeLessThan(base);
    expect(base % 100).toBe(0);
  });
  it('el precio sugerido nunca deja menos de U$S 1.000 de margen', () => {
    for (const v of seed().vehicles) expect(suggestedPrice(v) - v.costUSD - v.prepUSD).toBeGreaterThanOrEqual(1000);
  });
});
