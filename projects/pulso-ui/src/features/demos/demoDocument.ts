import type { DemoType } from '@/data/types'

/** Tipos de demo con los textos de la app vieja (#demo-type). */
export const DEMO_TYPES: ReadonlyArray<{ value: DemoType; label: string }> = [
  { value: 'booking', label: 'Agenda y confirmaciones' },
  { value: 'orders', label: 'Pedidos y catálogo' },
  { value: 'inventory', label: 'Stock y alertas' },
  { value: 'dashboard', label: 'Panel operativo' },
  { value: 'assistant', label: 'Asistente de consultas' },
]

export function demoTypeLabel(type: DemoType): string {
  return DEMO_TYPES.find((t) => t.value === type)?.label ?? type
}

const CONTENT: Record<DemoType, string> = {
  booking: `<h2>Agenda de hoy</h2><div class="kpis"><b>8 reservas</b><b>2 por confirmar</b></div><div class="item">09:00 · Ana — Confirmada</div><div class="item">10:30 · Marcos — Pendiente</div><button>Enviar recordatorio</button>`,
  orders: `<h2>Pedidos abiertos</h2><div class="kpis"><b>12 pedidos</b><b>USD 486</b></div><div class="item">#1042 · 3 productos — Preparando</div><div class="item">#1043 · 1 producto — Nuevo</div><button>Crear pedido</button>`,
  inventory: `<h2>Alertas de stock</h2><div class="kpis"><b>128 productos</b><b>6 alertas</b></div><div class="item">Producto A · 3 unidades — Bajo</div><div class="item">Producto B · 0 unidades — Reponer</div><button>Generar reposición</button>`,
  dashboard: `<h2>Operación de hoy</h2><div class="kpis"><b>24 tareas</b><b>87% a tiempo</b></div><div class="item">Pedidos procesados · 18/21</div><div class="item">Tiempo medio · 12 min</div><button>Ver detalle</button>`,
  assistant: `<h2>Asistente interno</h2><div class="chat"><p>¿Qué pedidos están demorados?</p><b>Hay 3 pedidos fuera del tiempo objetivo. Revisá #1041, #1048 y #1050.</b></div><input placeholder="Preguntá sobre la operación"><button>Consultar</button>`,
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Escapa datos del usuario antes de meterlos en el documento de la demo. */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c])
}

/**
 * Documento HTML autocontenido de la demo (misma plantilla que src/app.mjs `demoDocument`).
 * Solo recibe datos escapados; el iframe lo carga por `srcDoc`, nunca por innerHTML.
 */
export function buildDemoDocument(companyName: string, type: DemoType, goal: string): string {
  const name = escapeHtml(companyName || 'Empresa demo')
  const g = escapeHtml(goal || 'Reducir trabajo manual')
  const content = CONTENT[type]
  return `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#eff4f5;font:15px Arial;color:#17353d;padding:24px}.app{max-width:680px;margin:auto;background:#fff;border:1px solid #d8e3e5;border-radius:14px;overflow:hidden}.top{background:#102f39;color:#fff;padding:20px}.top b{font-size:22px}.top p{color:#bdd0d4;margin:6px 0 0}.body{padding:24px}h2{margin-top:0}.kpis{display:flex;gap:10px;margin:15px 0}.kpis b{background:#fae1cf;padding:13px;border-radius:8px;flex:1}.item,.chat{border:1px solid #dce6e8;padding:14px;border-radius:8px;margin:9px 0}button{background:#102f39;color:#fff;border:0;padding:11px 15px;border-radius:7px;margin-top:12px}input{width:100%;padding:12px;border:1px solid #ccdadd;border-radius:7px}.goal{font-size:12px;color:#71858b;margin-top:18px}</style></head><body><div class="app"><div class="top"><b>${name}</b><p>Demo ilustrativa · datos ficticios</p></div><div class="body">${content}<p class="goal"><b>Objetivo:</b> ${g}</p></div></div></body></html>`
}
