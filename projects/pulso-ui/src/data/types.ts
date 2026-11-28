// Forma exacta que valida validateWorkspace (src/cloud.mjs). Los campos opcionales
// son los que la app vieja deja sin escribir en algunos flujos.

/** Etapa del pipeline. Ausente en la empresa = 'Detectada'. */
export type Stage = 'Detectada' | 'Investigando' | 'Reunión' | 'Propuesta' | 'Piloto' | 'Cliente' | 'Archivada'

/** Huella digital pública registrada en Investigación. */
export interface Footprint {
  instagram: string // enlace o usuario tal como lo cargó el equipo
  facebook: string
  linkedin: string
  maps: string // ficha de Google Maps u OpenStreetMap
  notes: string // observaciones públicas
  updatedAt?: string // ISO
}

/** Entrada del cálculo de brecha (Planificación). */
export interface EconomicsInputs {
  hours: number // horas manuales por mes
  cost: number // USD por hora
  leads: number // oportunidades perdidas por mes
  ticket: number // ticket medio USD
  margin: number // margen de contribución 0-100
}

/** Resultado de calculateGap: inputs más el cálculo. */
export interface Economics extends EconomicsInputs {
  labor: number // horas × costo
  revenue: number // oportunidades × ticket × margen
  low: number
  mid: number
  high: number
}

export interface ScenarioAssumption {
  id: string
  label: string
  reduction: number
  recovery: number
}

/** Escenario financiero guardado por la investigación con IA. */
export interface AIScenario {
  inputs: Record<string, number>
  assumptions: ScenarioAssumption[]
  updatedAt: string // ISO
}

export interface ResearchSource {
  id: string
  url: string
  title: string
  publisher: string
  excerpt: string
  date: string | null
  trace: string
  reviewed: boolean
}

/** Informe de investigación devuelto por el servidor (validado por analysis-core). */
export interface ResearchReport {
  sources: ResearchSource[]
  [key: string]: unknown
}

export interface Company {
  id: string // id seguro (regex de validateBackup); UUID en altas
  name: string
  sector?: string // texto libre
  city?: string
  website?: string // http(s) o ''
  process?: string // proceso que parece manual
  pipeline?: Stage // etapa
  nextContact?: string // YYYY-MM-DD o ''
  owner?: string // responsable
  createdAt?: string // ISO
  updatedAt?: string // ISO
  sourceId?: string // 'osm:<type>/<id>' cuando viene del radar
  sourceUrl?: string // enlace al registro OSM
  footprint?: Footprint
  economics?: Economics
  demoId?: string // última demo generada
  aiScenario?: AIScenario
  aiReport?: ResearchReport
  aiJob?: string // id del trabajo de investigación en curso
}

export type RecordKind = 'evidence' | 'case'

/** Registro de evidencia o caso comparable. El `body` original nunca se reescribe. */
export interface EvidenceRecord {
  id: string // UUID
  title: string // hasta 180
  body: string // contenido original, hasta 12000
  source: string // URL o referencia
  date: string // YYYY-MM-DD, no futura
  type: 'hecho' | 'hipótesis'
  companyId: string // empresa vinculada ('' en casos sin empresa)
  sector: string // uno de SECTORS
  reviewed: boolean // revisado contra la fuente
  conditions: string // obligatorio en casos
  format: 'nota' | 'voz transcripta' | 'archivo de texto' | 'formulario'
  createdAt: string // ISO
  originId?: string // registro de origen si viene de una sugerencia de IA
  originalBody?: string
  ai?: { provider: string; model: string; generatedAt: string }
}

export type CaseRecord = EvidenceRecord

/** Análisis por empresa. Todos los campos de texto; caseIds vincula casos de la biblioteca. */
export interface Analysis {
  problem: string
  similarities: string
  differences: string
  hypothesis: string
  missing: string
  alternatives: string
  next: string
  caseIds: string[]
}

/** Medición del piloto. before/after son strings del formulario (validateBackup exige strings). */
export interface Pilot {
  reference: string
  before: string // minutos por ciclo manual
  after: string // minutos por ciclo con Pulso
  measurement: string
  feedback: string
  validated: boolean
}

/** Versión de informe emitida. Guarda copia de evidencia, casos y análisis. */
export interface Report {
  id: string
  companyId: string
  companyName: string
  createdAt: string // ISO
  facts: EvidenceRecord[] // hechos revisados
  hypotheses: EvidenceRecord[] // hipótesis y registros pendientes
  cases: CaseRecord[]
  analysis: Analysis
  missing: string[] // faltantes y límites declarados
  pilot: Pilot | null
  ready: boolean // false = borrador con evidencia incompleta
}

export type DemoType = 'booking' | 'orders' | 'inventory' | 'dashboard' | 'assistant'

/** Demo ilustrativa generada con datos ficticios. */
export interface Demo {
  id: string
  companyId: string
  title: string
  type: DemoType
  goal: string
  html: string
  createdAt: string
}

export interface Task {
  id: string
  title: string // 1-300 caracteres
  due: string // YYYY-MM-DD o ''
  status: 'pending' | 'done'
  createdAt: string
}

export type LabType = 'booking' | 'orders' | 'inventory' | 'dashboard' | 'assistant'

/** Fila de un laboratorio. Los campos dependen del tipo de flujo. */
export interface LabRow {
  id: string
  title: string
  contact?: string
  date?: string // datetime-local (booking) o YYYY-MM-DD (dashboard)
  status?: string
  quantity?: number
  amount?: number
  minimum?: number // stock mínimo (inventario)
  answer?: string // respuesta verificada (base de consultas)
}

/** Laboratorio interactivo. Máximo 500 filas. */
export interface Lab {
  id: string
  companyId: string
  title: string // hasta 150
  goal: string
  type: LabType
  sample: boolean // creado con datos de ejemplo
  rows: LabRow[]
  createdAt: string
  updatedAt?: string
}

/** Parte de la cartera dentro de Workspace.portfolio (localStorage 'pulso-intelligence'). */
export interface Portfolio {
  companies: Company[] // máximo 1000
  demos: Demo[] // máximo 200
  labs: Lab[] // máximo 100
  tasks: Task[] // máximo 2000
}

/** Parte de evidencia (localStorage 'pulso-evidence-v1'). No incluye empresas. */
export interface EvidenceData {
  version: 1
  evidence: EvidenceRecord[] // evidencia por empresa; evidence + cases <= 2000
  cases: CaseRecord[] // biblioteca de casos comparables
  analyses: Record<string, Analysis> // clave: id de empresa
  reports: Report[] // máximo 500
  pilots: Record<string, Pilot> // clave: id de empresa
}

/** Espacio de trabajo completo: lo que guarda GET/PUT /api/workspace. */
export interface Workspace {
  portfolio: Portfolio
  evidence: EvidenceData
}

export interface SyncState {
  status: 'idle' | 'saving' | 'saved' | 'offline' | 'conflict' | 'error'
  savedAt?: string // ISO del último guardado en el servidor
  message?: string // texto para el usuario
  local?: Workspace // copia local en conflicto
  remote?: Workspace // versión del servidor en conflicto
}
