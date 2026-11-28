import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CalendarClock, ChevronRight, ClipboardCheck, Clock3, Inbox, Landmark, Plus, Wrench } from 'lucide-react';
import { useMemo, useState } from 'react';
import { stale, unanswered } from '../logic';
import { go } from '../router';
import { dismissMission, setDrive, useStore } from '../store';
import type { State } from '../types';
import { BlurReveal, Button, Chip, Initials, Panel, cx } from '../ui/kit';
import { Patio } from '../ui/Patio';

type Mission = { id: string; urgency: string; title: string; detail: string; primary: { label: string; run: () => void }; secondary?: { label: string; run: () => void } };

function missions(s: State): Mission[] {
  const out: Mission[] = [];
  const unans = unanswered(s).sort((a, b) => a.minutesAgo - b.minutesAgo);
  for (const l of unans) {
    const conv = s.conversations.find((c) => c.leadId === l.id && !c.resolved);
    const v = s.vehicles.find((x) => x.id === l.vehicleId)!;
    out.push({ id: 'resp-' + l.id, urgency: l.minutesAgo <= 15 ? 'urgente' : 'hoy', title: `Respondé a ${l.name.split(' ')[0]}: pregunta por ${v.brand === 'Toyota' || v.body === 'pickup' ? 'la' : 'el'} ${v.model}`, detail: `Escribió por ${l.source} hace ${l.minutesAgo < 60 ? l.minutesAgo + ' min' : Math.round(l.minutesAgo / 60) + ' h'}. Quien responde primero suele quedarse con la venta.`, primary: { label: conv ? 'Abrir conversación' : 'Ver consulta', run: () => go(conv ? '/bandeja?c=' + conv.id : '/consultas?l=' + l.id) } });
  }
  for (const d of s.drives.filter((x) => x.status === 'sin confirmar')) {
    const l = s.leads.find((x) => x.id === d.leadId)!; const v = s.vehicles.find((x) => x.id === d.vehicleId)!;
    out.push({ id: 'drive-' + d.id, urgency: 'hoy', title: `Confirmá la prueba de las ${d.time} con ${l.name.split(' ')[0]}`, detail: `${v.brand} ${v.model} con ${d.seller.split(' ')[0]}. No respondió el recordatorio automático.`, primary: { label: 'Marcar confirmada', run: () => setDrive(d.id, 'confirmado') }, secondary: { label: 'Ver agenda', run: () => go('/agenda') } });
  }
  const st = stale(s);
  if (st.length) out.push({ id: 'stale', urgency: 'esta semana', title: `${st.length} unidades llevan más de 60 días en el patio`, detail: `Inmovilizan ${'U$S ' + st.reduce((a, v) => a + v.costUSD, 0).toLocaleString('es-UY')} de capital. Hay un precio sugerido para cada una.`, primary: { label: 'Verlas en el patio', run: () => go('/stock?f=quietos') } });
  return out.filter((m) => !s.dismissedMissions.includes(m.id));
}

function summary(waiting: number, out: number) {
  const a = waiting === 0 ? 'Todas las consultas tienen respuesta' : waiting === 1 ? 'Una consulta espera respuesta' : `${waiting} consultas esperan respuesta`;
  const b = out === 0 ? 'no hay autos en la calle con clientes' : out === 1 ? 'un auto está en la calle con un cliente' : `${out} autos están en la calle con clientes`;
  return `${a} y ${b}.`;
}

export function Hoy() {
  const s = useStore((x) => x);
  const ms = useMemo(() => missions(s), [s]);
  const [mi, setMi] = useState(0);
  const m = ms[Math.min(mi, ms.length - 1)];
  const hour = new Date().getHours();
  const greet = hour < 13 ? 'Buen día' : hour < 20 ? 'Buenas tardes' : 'Buenas noches';
  const today = new Date().toLocaleDateString('es-UY', { weekday: 'long', day: 'numeric', month: 'long' });

  const newToday = s.leads.filter((l) => l.minutesAgo < 720).length;
  const answered = s.leads.filter((l) => l.minutesAgo < 720 && l.lastContactMin !== null).length;
  const drivesToday = s.drives.length;
  const soldMonth = s.sales[s.sales.length - 1].units + s.leads.filter((l) => l.stage === 'cerrado' && l.id.startsWith('l_')).length;
  const funnel = [
    { label: 'Consultas de hoy', n: newToday }, { label: 'Respondidas', n: answered },
    { label: 'Pruebas de manejo', n: drivesToday }, { label: 'Vendidos en el mes', n: soldMonth },
  ];

  const attention = [
    { icon: Inbox, label: 'Consultas sin responder', n: unanswered(s).length, to: '/bandeja', hot: unanswered(s).length > 0 },
    { icon: Clock3, label: 'Unidades con más de 60 días', n: stale(s).length, to: '/stock?f=quietos', hot: stale(s).length > 0 },
    { icon: ClipboardCheck, label: 'Tasaciones esperando oferta', n: s.appraisals.filter((a) => a.status === 'pendiente').length, to: '/tasaciones' },
    { icon: Landmark, label: 'Créditos en análisis', n: s.finance.filter((f) => f.status === 'en análisis').length, to: '/financiacion' },
    { icon: Wrench, label: 'Autos en el taller', n: s.service.filter((j) => j.status === 'en box').length, to: '/taller' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-gris first-letter:uppercase">{today} · showroom abierto hasta las 19:00</p>
        <div className="flex gap-2">
          <Button onClick={() => go('/tasaciones?nueva=1')}><ClipboardCheck className="size-4" />Tasar un usado</Button>
          <Button variant="primary" onClick={() => go('/consultas?nueva=1')}><Plus className="size-4" />Nueva consulta</Button>
        </div>
      </div>

      <section className="on-dark asfalto overflow-hidden rounded-[14px] text-white">
        <div className="grid gap-6 p-6 md:grid-cols-[1fr_auto] md:p-7">
          <div>
            <BlurReveal as="h1" text={`${greet}, Martín.`} className="display block text-[40px] font-semibold leading-none md:text-[48px]" />
            <BlurReveal as="p" delay={0.25} text={summary(unanswered(s).length, s.drives.filter((d) => d.status === 'en ruta').length)} className="mt-3 block max-w-[52ch] text-[16px] text-white/70" />
          </div>
          {/* Embudo del día: es una secuencia real, por eso va en orden y con flechas */}
          <ol className="flex items-stretch self-end overflow-hidden rounded-[10px] bg-white/[.06]">
            {funnel.map((f, i) => (
              <li key={f.label} className={cx('relative min-w-[92px] px-4 py-3', i > 0 && 'border-l border-white/10')}>
                <div className="display tnum text-[30px] font-semibold leading-none">{f.n}</div>
                <div className="mt-1 text-[12.5px] leading-tight text-white/55">{f.label}</div>
              </li>
            ))}
          </ol>
        </div>

        <AnimatePresence mode="wait">
          {m && (
            <motion.div key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              className="flex flex-wrap items-center gap-4 border-t border-white/10 bg-senal/[.09] px-6 py-4 md:px-7">
              <span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-senal text-tinta"><AlertTriangle className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-senal">Pendiente {Math.min(mi, ms.length - 1) + 1} de {ms.length} · {m.urgency}</div>
                <div className="display text-[21px] font-semibold leading-tight">{m.title}</div>
                <div className="text-[14px] text-white/60">{m.detail}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {ms.length > 1 && <Button variant="dark" onClick={() => setMi((mi + 1) % ms.length)}>Siguiente</Button>}
                {m.secondary && <Button variant="dark" onClick={m.secondary.run}>{m.secondary.label}</Button>}
                <Button variant="signal" onClick={m.primary.run}>{m.primary.label}</Button>
                <button onClick={() => dismissMission(m.id)} className="px-2 text-[13px] text-white/45 hover:text-white">Ocultar</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <Panel title="El patio ahora" sub="Tocá un auto para ver la ficha. Los filtros resaltan dónde está cada cosa." action={<Button variant="quiet" onClick={() => go('/stock')}>Ver stock completo</Button>} bodyClass="p-4">
        <Patio />
      </Panel>

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Panel title="Pruebas de manejo de hoy" sub="Ordenadas por hora" action={<Button variant="quiet" onClick={() => go('/agenda')}>Agenda</Button>}>
          <ul className="divide-y divide-linea">
            {s.drives.map((d) => {
              const l = s.leads.find((x) => x.id === d.leadId)!; const v = s.vehicles.find((x) => x.id === d.vehicleId)!;
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="display tnum w-12 text-[18px] font-semibold">{d.time}</span>
                  <Initials name={l.name} />
                  <div className="min-w-0 flex-1"><div className="font-medium">{l.name}</div><div className="text-[13px] text-gris">{v.brand} {v.model} {v.year} con {d.seller.split(' ')[0]}</div></div>
                  <DriveAction id={d.id} status={d.status} />
                </li>
              );
            })}
          </ul>
        </Panel>
        <Panel title="Requiere atención">
          <ul className="divide-y divide-linea">
            {attention.map((a) => (
              <li key={a.label}><button onClick={() => go(a.to)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-hormigon/40">
                <span className={cx('grid size-8 place-items-center rounded-[8px]', a.hot ? 'bg-senal-claro text-[#8a5a00]' : 'bg-hormigon text-gris')}><a.icon className="size-4" /></span>
                <span className="flex-1">{a.label}</span><span className="display tnum text-[18px] font-semibold">{a.n}</span><ChevronRight className="size-4 text-gris-2" />
              </button></li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Lo último que pasó">
        <ul className="divide-y divide-linea">
          {s.activity.slice(0, 6).map((a, i) => (
            <li key={i} className="flex gap-4 px-4 py-2.5 text-[14.5px]"><span className="tnum w-11 shrink-0 text-gris">{a.at}</span><span className="flex-1">{a.text}</span>{a.kind === 'auto' && <Chip className="bg-patente-claro text-patente">Automático</Chip>}</li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

export function DriveAction({ id, status }: { id: string; status: string }) {
  if (status === 'sin confirmar') return <div className="flex items-center gap-2"><Chip className="bg-senal-claro text-[#8a5a00]">Sin confirmar</Chip><Button onClick={() => setDrive(id, 'confirmado')}>Confirmar</Button></div>;
  if (status === 'confirmado') return <div className="flex items-center gap-2"><Chip className="bg-ok-claro text-ok">Confirmada</Chip><Button onClick={() => setDrive(id, 'en ruta')}><CalendarClock className="size-4" />Salió a manejar</Button></div>;
  if (status === 'en ruta') return <div className="flex items-center gap-2"><Chip className="bg-senal text-tinta">En la calle</Chip><Button onClick={() => setDrive(id, 'hecho')}>Volvió</Button></div>;
  return <Chip className="bg-hormigon text-gris">{status === 'hecho' ? 'Hecha' : 'No vino'}</Chip>;
}
