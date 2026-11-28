// Referentes funcionales de src/app.mjs (references). Se eligen por sector; «all» aplica a todos.
export interface FunctionalReference {
  sector: string[]
  name: string
  pattern: string
  source: string
  fit: string
}

export const REFERENCES: FunctionalReference[] = [
  {
    sector: ['retail', 'comercio', 'supermercado', 'ferretería', 'tienda'],
    name: 'Zoho Inventory',
    pattern: 'Inventario, pedidos, alertas y flujos conectados por webhooks.',
    source: 'https://www.zoho.com/inventory/',
    fit: 'Control de stock y seguimiento de pedidos',
  },
  {
    sector: ['gastronomía', 'panadería', 'restaurante', 'alimentos'],
    name: "Domino's",
    pattern: 'Pedido digital y seguimiento como parte central de la experiencia.',
    source: 'https://www.dominos.com/',
    fit: 'Pedidos estructurados y estado visible',
  },
  {
    sector: ['servicios', 'belleza', 'peluquería', 'salud', 'taller'],
    name: 'Fresha',
    pattern: 'Reserva online, agenda, recordatorios y gestión de clientes.',
    source: 'https://www.fresha.com/',
    fit: 'Agenda y reducción de coordinación manual',
  },
  {
    sector: ['all'],
    name: 'Shopify Flow',
    pattern: 'Automatizaciones basadas en eventos para operaciones de comercio.',
    source: 'https://www.shopify.com/flow',
    fit: 'Reglas, notificaciones y tareas repetitivas',
  },
]

/** Hasta tres referentes del sector de la empresa (misma regla que renderBenchmarks). */
export function referencesFor(sector: string | undefined): FunctionalReference[] {
  const s = (sector || '').toLowerCase()
  return REFERENCES.filter((r) => r.sector.includes('all') || r.sector.some((x) => s.includes(x))).slice(0, 3)
}
