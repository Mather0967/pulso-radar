import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { View } from './routes'

/** Cada vista es un chunk aparte: se carga la primera vez que se abre. */
export const VIEW_COMPONENTS: Record<View, LazyExoticComponent<ComponentType>> = {
  command: lazy(() => import('@/features/command')),
  companies: lazy(() => import('@/features/companies')),
  workspace: lazy(() => import('@/features/workspace')),
  radar: lazy(() => import('@/features/radar')),
  research: lazy(() => import('@/features/research')),
  benchmark: lazy(() => import('@/features/benchmark')),
  demos: lazy(() => import('@/features/demos')),
  agent: lazy(() => import('@/features/agent')),
  labs: lazy(() => import('@/features/labs')),
}

/** Textos exactos de la app vieja (src/app.mjs, `labels`). «Laboratorios» usa los de Demo Lab. */
export type PrimaryAction = 'add-company' | 'create-lab' | 'open-dossier'

export type ViewMeta = {
  kicker: string
  crumb: string
  title: string
  copy: string
  primaryLabel: string
  primaryAction: PrimaryAction
}

export const VIEW_META: Record<View, ViewMeta> = {
  command: {
    kicker: 'WORKSPACE RIVECT',
    crumb: 'Inicio',
    title: 'La claridad se convierte en acción.',
    copy: 'Tu cartera, evidencia y próximos pasos. Un espacio para investigar mejor y construir con propósito.',
    primaryLabel: 'Agregar empresa',
    primaryAction: 'add-company',
  },
  companies: {
    kicker: 'CARTERA',
    crumb: 'Empresas',
    title: 'Una vista única de cada empresa, su evidencia y el próximo paso.',
    copy: 'Agregá empresas manualmente o desde el radar público de Rivera y Livramento.',
    primaryLabel: 'Agregar empresa',
    primaryAction: 'add-company',
  },
  workspace: {
    kicker: 'INTELIGENCIA COMERCIAL',
    crumb: 'Ciclo de oportunidad',
    title: 'La evidencia abre oportunidades.',
    copy: 'Del conocimiento local a una reunión mejor preparada. Fuentes, contexto y decisiones que podés defender.',
    primaryLabel: 'Agregar empresa',
    primaryAction: 'add-company',
  },
  radar: {
    kicker: 'FUENTE LOCAL',
    crumb: 'Radar Rivera',
    title: 'Descubrí empresas cercanas para incorporar.',
    copy: 'OpenStreetMap aporta registros públicos; no confirma actividad ni necesidad de compra.',
    primaryLabel: 'Abrir expediente',
    primaryAction: 'open-dossier',
  },
  research: {
    kicker: 'INVESTIGACIÓN',
    crumb: 'Huella digital',
    title: 'Convertí presencia pública en un expediente trazable.',
    copy: 'Enlaces, canales, señales operativas y vacíos visibles; hechos separados de hipótesis.',
    primaryLabel: 'Abrir expediente',
    primaryAction: 'open-dossier',
  },
  benchmark: {
    kicker: 'PLANIFICACIÓN',
    crumb: 'Escenarios',
    title: 'Hacé explícitos tus supuestos.',
    copy: 'Explorá horas, costos y oportunidades declaradas. Estas cifras no demuestran ahorro ni demanda comercial.',
    primaryLabel: 'Abrir expediente',
    primaryAction: 'open-dossier',
  },
  demos: {
    kicker: 'DEMO LAB',
    crumb: 'Demo Lab',
    title: 'Una demo a medida del proceso de la empresa.',
    copy: 'Armá una demostración comercial sobre el proceso de una empresa de tu cartera, lista para mostrar en la reunión.',
    primaryLabel: 'Crear laboratorio',
    primaryAction: 'create-lab',
  },
  labs: {
    kicker: 'LABORATORIOS',
    crumb: 'Laboratorios',
    title: 'Prototipos operativos para probar un flujo.',
    copy: 'Agenda, pedidos, inventario o tareas con datos de prueba: registros editables, respaldo y exportación.',
    primaryLabel: 'Crear laboratorio',
    primaryAction: 'create-lab',
  },
  agent: {
    kicker: 'INTELIGENCIA COMERCIAL',
    crumb: 'Informe de empresa',
    title: 'Investigá. Compará. Anticipá.',
    copy: 'Fuentes públicas, escenarios de dinero y tiempo, y riesgos para diseñar un piloto defendible.',
    primaryLabel: 'Abrir expediente',
    primaryAction: 'open-dossier',
  },
}

/** Acciones que la vista activa debe atender (las implementan las features). */
export const SHELL_ACTION_EVENT = 'pulso:shell-action'

export type ShellActionDetail = { action: PrimaryAction; view: View }

export function emitShellAction(action: PrimaryAction, view: View): void {
  window.dispatchEvent(new CustomEvent<ShellActionDetail>(SHELL_ACTION_EVENT, { detail: { action, view } }))
}
