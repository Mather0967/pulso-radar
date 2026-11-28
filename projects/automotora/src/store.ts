import { useRef, useSyncExternalStore } from 'react';
import { seed, SPOTS } from './data';
import type { Activity, Lead, LeadStage, ServiceJob, State, TestDrive, VehicleStatus } from './types';

const KEY = 'rivect-costanera-v1';

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...seed(), ...JSON.parse(raw) } as State;
  } catch { /* almacenamiento bloqueado o dañado: se arranca del escenario inicial */ }
  return seed();
}

let state: State = load();
const listeners = new Set<() => void>();

function set(fn: (s: State) => State) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* sin persistencia, la demo sigue */ }
  listeners.forEach((l) => l());
}

export const getState = () => state;
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
/** El resultado del selector se recalcula solo cuando cambia el estado: los filtros devuelven arreglos nuevos y sin esto React entra en bucle. */
export function useStore<T>(sel: (s: State) => T): T {
  const memo = useRef<{ s: State; v: T } | null>(null);
  return useSyncExternalStore(subscribe, () => {
    if (!memo.current || memo.current.s !== state) memo.current = { s: state, v: sel(state) };
    return memo.current.v;
  });
}

const now = () => new Date().toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit' });
const log = (s: State, text: string, kind: Activity['kind']): Activity[] => [{ at: now(), text, kind }, ...s.activity].slice(0, 40);
const mark = (s: State, ...steps: string[]) => ({ ...s.done, ...Object.fromEntries(steps.map((k) => [k, true as const])) });
const vehicleName = (s: State, id: string) => { const v = s.vehicles.find((x) => x.id === id); return v ? `${v.brand} ${v.model}` : 'vehículo'; };
const freeSpot = (s: State, zones: readonly (readonly string[])[]) => zones.flat().find((sp) => !s.vehicles.some((v) => v.spot === sp));

// ---------- Acciones ----------

export function reset() { try { localStorage.removeItem(KEY); } catch { /* nada */ } set(() => seed()); }

export function markStep(step: string) { if (!state.done[step]) set((s) => ({ ...s, done: mark(s, step) })); }

export function reply(convId: string, text: string) {
  set((s) => {
    const conv = s.conversations.find((c) => c.id === convId);
    if (!conv) return s;
    return {
      ...s,
      conversations: s.conversations.map((c) => c.id === convId ? { ...c, unread: false, messages: [...c.messages, { from: 'equipo', text, at: now() }] } : c),
      leads: s.leads.map((l) => l.id === conv.leadId ? { ...l, stage: l.stage === 'nuevo' ? 'contactado' : l.stage, lastContactMin: 0 } : l),
      activity: log(s, `Respondiste a ${conv.name}`, 'consulta'),
      done: mark(s, 'respondio'),
    };
  });
}

export function readConversation(id: string) { set((s) => ({ ...s, conversations: s.conversations.map((c) => c.id === id ? { ...c, unread: false } : c) })); }
export function resolveConversation(id: string) { set((s) => ({ ...s, conversations: s.conversations.map((c) => c.id === id ? { ...c, resolved: true, unread: false } : c) })); }

let incoming = 0;
/** Simula una consulta entrante desde Instagram. Si la automatización de primera respuesta está activa, contesta sola. */
export function simulateIncoming(): string {
  const n = ++incoming + state.conversations.length;
  const leadId = `l_sim${n}`, convId = `c_sim${n}`;
  const people = [['Martina Cabrera', 'v13', 'Nissan Kicks'], ['Federico Rosas', 'v04', 'Chevrolet Onix'], ['Agustina Pereira', 'v19', 'Citroën C3']];
  const [name, vehicleId, model] = people[(n - 1) % people.length];
  const lead: Lead = { id: leadId, name, phone: '09' + (1000000 + n * 7351).toString().slice(0, 7), source: 'Instagram', vehicleId, stage: 'nuevo', seller: 'Carolina Suárez', minutesAgo: 0, lastContactMin: null };
  set((s) => ({
    ...s,
    leads: [lead, ...s.leads],
    conversations: [{ id: convId, name, channel: 'Instagram', leadId, tag: 'Precio', unread: true, resolved: false, messages: [{ from: 'cliente', text: `Hola! Vi el ${model} en el perfil. ¿Sigue disponible? ¿Cuál es el precio final?`, at: now() }] }, ...s.conversations],
    activity: log(s, `${name} preguntó por el ${model} en Instagram`, 'consulta'),
    done: mark(s, 'simulo'),
  }));
  const autoOn = state.automations.find((a) => a.id === 'a_respuesta')?.active;
  if (autoOn) {
    setTimeout(() => set((s) => {
      const v = s.vehicles.find((x) => x.id === vehicleId)!;
      const text = `Hola ${name.split(' ')[0]}, gracias por escribir. El ${v.brand} ${v.model} ${v.version} ${v.year} sigue disponible: ${v.km ? v.km.toLocaleString('es-UY') + ' km' : '0 km'}, U$S ${v.priceUSD.toLocaleString('es-UY')}. ¿Querés venir a manejarlo? Tenemos lugar hoy a las 16:00 o mañana a las 10:30.`;
      return {
        ...s,
        conversations: s.conversations.map((c) => c.id === convId ? { ...c, messages: [...c.messages, { from: 'auto', text, at: now() }] } : c),
        automations: s.automations.map((a) => a.id === 'a_respuesta' ? { ...a, history: [{ at: 'hoy ' + now(), text: `Respondió a ${name} (${model}) en 2 s` }, ...a.history] } : a),
        activity: log(s, `Respuesta automática a ${name}`, 'auto'),
      };
    }), 1800);
  }
  return convId;
}

export function addLead(data: Pick<Lead, 'name' | 'phone' | 'source' | 'vehicleId' | 'seller'>): string {
  const id = 'l_new' + Date.now();
  set((s) => ({ ...s, leads: [{ ...data, id, stage: 'nuevo', minutesAgo: 0, lastContactMin: null }, ...s.leads], activity: log(s, `Consulta nueva de ${data.name} (${vehicleName(s, data.vehicleId)})`, 'consulta'), done: mark(s, 'cargo-consulta') }));
  return id;
}

export function addAppraisal(data: { client: string; vehicle: string; year: number; km: number; state: 1 | 2 | 3 | 4 | 5; marketUSD: number }): string {
  const id = 't' + Date.now();
  set((s) => ({ ...s, appraisals: [{ ...data, id, offerUSD: null, status: 'pendiente' }, ...s.appraisals], activity: log(s, `Tasación cargada: ${data.vehicle} ${data.year} de ${data.client}`, 'venta') }));
  return id;
}

export function moveLead(id: string, stage: LeadStage) {
  set((s) => {
    const lead = s.leads.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return s;
    let vehicles = s.vehicles;
    let activity = log(s, `${lead.name}: pasó a ${STAGE_LABEL[stage].toLowerCase()}`, 'venta');
    if (stage === 'cerrado') {
      const spot = freeSpot(s, [SPOTS.delivery]);
      vehicles = vehicles.map((v) => v.id === lead.vehicleId ? { ...v, status: 'entrega' as VehicleStatus, published: false, spot: spot ?? v.spot } : v);
      activity = log(s, `Vendido: ${vehicleName(s, lead.vehicleId)} a ${lead.name}`, 'venta');
    }
    return { ...s, vehicles, activity, leads: s.leads.map((l) => l.id === id ? { ...l, stage, lastContactMin: 0 } : l), done: stage === 'cerrado' ? mark(s, 'cerro') : s.done };
  });
}

export function scheduleDrive(leadId: string, time: string) {
  set((s) => {
    const lead = s.leads.find((l) => l.id === leadId)!;
    const drive: TestDrive = { id: 'd' + Date.now(), leadId, vehicleId: lead.vehicleId, time, seller: lead.seller, status: 'confirmado' };
    return {
      ...s,
      drives: [...s.drives, drive].sort((a, b) => a.time.localeCompare(b.time)),
      leads: s.leads.map((l) => l.id === leadId ? { ...l, stage: 'prueba', lastContactMin: 0 } : l),
      activity: log(s, `Prueba de manejo agendada: ${lead.name}, ${time}`, 'venta'),
      done: mark(s, 'agendo'),
    };
  });
}

export function setDrive(id: string, status: TestDrive['status']) {
  set((s) => {
    const d = s.drives.find((x) => x.id === id)!;
    const vStatus: VehicleStatus | null = status === 'en ruta' ? 'prueba' : status === 'hecho' || status === 'no vino' ? 'disponible' : null;
    return {
      ...s,
      drives: s.drives.map((x) => x.id === id ? { ...x, status } : x),
      vehicles: vStatus ? s.vehicles.map((v) => v.id === d.vehicleId && v.status !== 'reservado' ? { ...v, status: vStatus } : v) : s.vehicles,
      activity: log(s, `Prueba de manejo ${status}: ${vehicleName(s, d.vehicleId)}`, 'venta'),
      done: status === 'en ruta' ? mark(s, 'en-ruta') : s.done,
    };
  });
}

export function setPrice(vehicleId: string, priceUSD: number) {
  set((s) => ({
    ...s,
    vehicles: s.vehicles.map((v) => v.id === vehicleId ? { ...v, priceUSD } : v),
    activity: log(s, `Nuevo precio para ${vehicleName(s, vehicleId)}: U$S ${priceUSD.toLocaleString('es-UY')}`, 'stock'),
    done: mark(s, 'bajo-precio'),
  }));
}

export function setVehicleStatus(vehicleId: string, status: VehicleStatus) {
  set((s) => ({ ...s, vehicles: s.vehicles.map((v) => v.id === vehicleId ? { ...v, status } : v), activity: log(s, `${vehicleName(s, vehicleId)}: ${STATUS_LABEL[status].toLowerCase()}`, 'stock') }));
}

export function offerAppraisal(id: string, offerUSD: number) {
  set((s) => {
    const a = s.appraisals.find((x) => x.id === id)!;
    return { ...s, appraisals: s.appraisals.map((x) => x.id === id ? { ...x, offerUSD, status: 'ofertada' } : x), activity: log(s, `Oferta de toma a ${a.client}: U$S ${offerUSD.toLocaleString('es-UY')} por ${a.vehicle}`, 'venta'), done: mark(s, 'taso') };
  });
}
export function setAppraisal(id: string, status: 'aceptada' | 'rechazada') {
  set((s) => ({ ...s, appraisals: s.appraisals.map((x) => x.id === id ? { ...x, status } : x) }));
}

export function requestFinance(leadId: string, amountUSD: number, months: number) {
  set((s) => {
    const lead = s.leads.find((l) => l.id === leadId)!;
    return {
      ...s,
      finance: [{ id: 'f' + Date.now(), leadId, amountUSD, months, status: 'en análisis', lender: 'Banco (simulado)' }, ...s.finance],
      leads: s.leads.map((l) => l.id === leadId ? { ...l, financing: true } : l),
      activity: log(s, `Solicitud de crédito para ${lead.name}: U$S ${amountUSD.toLocaleString('es-UY')} en ${months} cuotas`, 'venta'),
      done: mark(s, 'financio'),
    };
  });
}

export function setService(id: string, status: ServiceJob['status']) {
  set((s) => {
    const job = s.service.find((j) => j.id === id)!;
    let vehicles = s.vehicles;
    let done = s.done;
    let activity = log(s, `Taller: ${job.vehicle} ${status}`, 'taller');
    if (status === 'listo' && job.vehicleId) {
      const v = s.vehicles.find((x) => x.id === job.vehicleId);
      if (v?.status === 'preparacion') {
        const spot = freeSpot(s, [SPOTS.patioA, SPOTS.patioB]);
        vehicles = vehicles.map((x) => x.id === v.id ? { ...x, status: 'disponible', published: true, spot: spot ?? x.spot } : x);
        activity = log(s, `${v.brand} ${v.model} pasó al patio (${spot}) y se publicó`, 'stock');
        done = mark(s, 'publico');
      }
    }
    return { ...s, vehicles, done, activity, service: s.service.map((j) => j.id === id ? { ...j, status } : j) };
  });
}

export function toggleAutomation(id: string) { set((s) => ({ ...s, automations: s.automations.map((a) => a.id === id ? { ...a, active: !a.active } : a) })); }

export function runAutomation(id: string) {
  set((s) => {
    const a = s.automations.find((x) => x.id === id)!;
    const staleCount = s.vehicles.filter((v) => v.status === 'disponible' && v.daysInStock >= 60).length;
    const text = id === 'a_estancado' ? `${staleCount} unidades con más de 60 días: precios sugeridos enviados al encargado` : `Ejecución manual: ${a.result.toLowerCase()}`;
    return { ...s, automations: s.automations.map((x) => x.id === id ? { ...x, history: [{ at: 'hoy ' + now(), text }, ...x.history] } : x), activity: log(s, `${a.name}: ${text}`, 'auto'), done: mark(s, 'ejecuto', 'ejecuto-' + id) };
  });
}

export function dismissMission(id: string) { set((s) => ({ ...s, dismissedMissions: [...s.dismissedMissions, id] })); }

export const STAGE_LABEL: Record<LeadStage, string> = { nuevo: 'Nuevo', contactado: 'Contactado', prueba: 'Prueba de manejo', negociacion: 'Negociación', cerrado: 'Vendido', perdido: 'Perdido' };
export const STATUS_LABEL: Record<VehicleStatus, string> = { disponible: 'Disponible', reservado: 'Reservado', prueba: 'En prueba de manejo', preparacion: 'En preparación', entrega: 'Para entregar' };
