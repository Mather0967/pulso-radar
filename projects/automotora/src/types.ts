export type VehicleStatus = 'disponible' | 'reservado' | 'prueba' | 'preparacion' | 'entrega';
export type Fuel = 'Nafta' | 'Diésel' | 'Híbrido' | 'Eléctrico';

export interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  km: number;
  fuel: Fuel;
  gearbox: 'Manual' | 'Automática';
  color: { name: string; hex: string };
  body: 'sedan' | 'hatch' | 'suv' | 'pickup';
  condition: '0 km' | 'Usado';
  priceUSD: number;
  costUSD: number;
  prepUSD: number;
  status: VehicleStatus;
  spot: string;
  daysInStock: number;
  views7d: number;
  published: boolean;
}

export type LeadStage = 'nuevo' | 'contactado' | 'prueba' | 'negociacion' | 'cerrado' | 'perdido';
export type Source = 'MercadoLibre' | 'Instagram' | 'WhatsApp' | 'Web' | 'Showroom' | 'Referido';

export interface Lead {
  id: string;
  name: string;
  phone: string;
  source: Source;
  vehicleId: string;
  stage: LeadStage;
  seller: string;
  minutesAgo: number;
  lastContactMin: number | null;
  tradeIn?: string;
  financing?: boolean;
  note?: string;
}

export interface TestDrive {
  id: string;
  leadId: string;
  vehicleId: string;
  time: string;
  seller: string;
  status: 'sin confirmar' | 'confirmado' | 'en ruta' | 'hecho' | 'no vino';
}

export interface Message { from: 'cliente' | 'equipo' | 'auto'; text: string; at: string }
export interface Conversation {
  id: string;
  name: string;
  channel: 'WhatsApp' | 'Instagram' | 'MercadoLibre' | 'Web';
  leadId?: string;
  tag: 'Precio' | 'Prueba de manejo' | 'Financiación' | 'Tasación' | 'Taller';
  unread: boolean;
  resolved: boolean;
  messages: Message[];
}

export interface Appraisal {
  id: string;
  client: string;
  vehicle: string;
  year: number;
  km: number;
  state: 1 | 2 | 3 | 4 | 5;
  marketUSD: number;
  offerUSD: number | null;
  status: 'pendiente' | 'ofertada' | 'aceptada' | 'rechazada';
  leadId?: string;
}

export interface FinanceRequest {
  id: string;
  leadId: string;
  amountUSD: number;
  months: number;
  status: 'en análisis' | 'aprobada' | 'observada';
  lender: string;
}

export interface ServiceJob {
  id: string;
  plate: string;
  vehicle: string;
  client: string;
  kind: 'Service 10.000 km' | 'Service 20.000 km' | 'Preparación para venta' | 'Garantía' | 'Alineación y balanceo' | 'Chapa y pintura';
  time: string;
  bay: 'Box 1' | 'Box 2' | 'Box 3' | 'Lavadero';
  status: 'agendado' | 'en box' | 'listo' | 'entregado';
  vehicleId?: string;
}

export interface Automation {
  id: string;
  name: string;
  summary: string;
  icon: 'zap' | 'clock' | 'car' | 'message' | 'tag' | 'wrench';
  active: boolean;
  trigger: string;
  condition: string;
  actions: string[];
  result: string;
  sample: string;
  template: string;
  history: { at: string; text: string }[];
  impact: { label: string; value: string }[];
}

export interface Activity { at: string; text: string; kind: 'venta' | 'consulta' | 'auto' | 'taller' | 'stock' }

export interface State {
  vehicles: Vehicle[];
  leads: Lead[];
  drives: TestDrive[];
  conversations: Conversation[];
  appraisals: Appraisal[];
  finance: FinanceRequest[];
  service: ServiceJob[];
  automations: Automation[];
  activity: Activity[];
  sales: { month: string; units: number; revenueUSD: number; marginUSD: number }[];
  /** Pasos de los recorridos que ya ocurrieron. Se marcan solo cuando la acción sucede. */
  done: Record<string, true>;
  dismissedMissions: string[];
}
