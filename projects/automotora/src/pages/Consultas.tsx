import { Banknote, CalendarPlus, CarFront, ClipboardCheck, MessageCircle, Phone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SELLERS } from '../data';
import { go, openVehicle, useRoute } from '../router';
import { addLead, moveLead, scheduleDrive, STAGE_LABEL, useStore } from '../store';
import type { Lead, LeadStage, Source } from '../types';
import { Button, Chip, Field, PageHead, Panel, cx, inputCls, usd } from '../ui/kit';

const STAGES: LeadStage[] = ['nuevo', 'contactado', 'prueba', 'negociacion', 'cerrado'];
const SOURCES: Source[] = ['MercadoLibre', 'Instagram', 'WhatsApp', 'Web', 'Showroom', 'Referido'];
const ago = (m: number | null) => m === null ? 'sin respuesta' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`;

export function Consultas() {
  const { query } = useRoute();
  const leads = useStore((s) => s.leads);
  const vehicles = useStore((s) => s.vehicles);
  const [sel, setSel] = useState<string | null>(query.get('l'));
  const [creating, setCreating] = useState(query.get('nueva') === '1');
  const [showLost, setShowLost] = useState(false);
  useEffect(() => { if (query.get('l')) setSel(query.get('l')); if (query.get('nueva') === '1') setCreating(true); }, [query]);

  const lead = leads.find((l) => l.id === sel);
  const veh = (id: string) => vehicles.find((v) => v.id === id)!;
  const lost = leads.filter((l) => l.stage === 'perdido');

  return (
    <div>
      <PageHead title="Consultas" sub="Cada persona que preguntó por un auto, desde la primera consulta hasta la entrega. Tocá una tarjeta para cambiar la etapa o agendar la prueba." actions={<Button variant="primary" onClick={() => { setCreating(true); setSel(null); }}>Cargar consulta</Button>} />
      <div className={cx('grid gap-4', (lead || creating) && 'xl:grid-cols-[1fr_380px]')}>
        <div className="scroll-thin overflow-x-auto pb-2">
          <div className="grid min-w-[980px] grid-cols-5 gap-3">
            {STAGES.map((st) => {
              const col = leads.filter((l) => l.stage === st);
              return (
                <div key={st} className="rounded-[10px] bg-hormigon-2/60 p-2">
                  <div className="flex items-baseline justify-between px-1.5 pb-2 pt-1"><h2 className="text-[16px] font-semibold">{STAGE_LABEL[st]}</h2><span className="tnum text-[13px] text-gris">{col.length}</span></div>
                  <ul className="space-y-2">
                    {col.map((l) => {
                      const v = veh(l.vehicleId);
                      const waiting = l.stage === 'nuevo' && l.lastContactMin === null;
                      return (
                        <li key={l.id}>
                          <button onClick={() => { setSel(l.id); setCreating(false); }} aria-current={sel === l.id}
                            className={cx('w-full rounded-[8px] border bg-chapa p-3 text-left transition-colors', sel === l.id ? 'border-patente ring-1 ring-patente' : 'border-linea hover:border-gris-2')}>
                            <div className="flex items-start justify-between gap-2"><span className="font-medium leading-tight">{l.name}</span>{waiting && <span className="mt-1 size-2 shrink-0 rounded-full bg-senal" aria-label="Sin responder" />}</div>
                            <div className="mt-0.5 text-[13px] text-gris">{v.brand} {v.model} {v.year}</div>
                            <div className="mt-2 flex flex-wrap gap-1">
                              <Chip className="bg-hormigon text-gris">{l.source}</Chip>
                              {l.tradeIn && <Chip className="bg-patente-claro text-patente">Entrega usado</Chip>}
                              {l.financing && <Chip className="bg-hormigon text-gris">Financia</Chip>}
                            </div>
                            <div className={cx('mt-2 text-[12.5px]', waiting ? 'font-medium text-[#8a5a00]' : 'text-gris-2')}>{waiting ? `Esperando hace ${l.minutesAgo} min` : `Último contacto ${ago(l.lastContactMin)}`}</div>
                          </button>
                        </li>
                      );
                    })}
                    {col.length === 0 && <li className="px-2 py-6 text-center text-[13px] text-gris-2">Nadie en esta etapa</li>}
                  </ul>
                </div>
              );
            })}
          </div>
          <button className="mt-3 text-[14px] text-gris underline-offset-2 hover:underline" onClick={() => setShowLost(!showLost)}>{showLost ? 'Ocultar' : 'Ver'} perdidas ({lost.length})</button>
          {showLost && <ul className="mt-2 space-y-1 text-[14px] text-gris">{lost.map((l) => <li key={l.id}>{l.name}: {veh(l.vehicleId).model}. {l.note}</li>)}</ul>}
        </div>

        {creating && <NewLead onDone={(id) => { setCreating(false); setSel(id); }} onCancel={() => setCreating(false)} />}
        {lead && !creating && <LeadDetail lead={lead} onClose={() => setSel(null)} />}
      </div>
    </div>
  );
}

function LeadDetail({ lead, onClose }: { lead: Lead; onClose: () => void }) {
  const v = useStore((s) => s.vehicles.find((x) => x.id === lead.vehicleId))!;
  const conv = useStore((s) => s.conversations.find((c) => c.leadId === lead.id));
  const drive = useStore((s) => s.drives.find((d) => d.leadId === lead.id));
  const trade = useStore((s) => s.appraisals.find((a) => a.leadId === lead.id));
  const [time, setTime] = useState('16:00');
  return (
    <Panel className="h-fit xl:sticky xl:top-6" title={lead.name} sub={`${lead.source} · atiende ${lead.seller}`} action={<button onClick={onClose} aria-label="Cerrar ficha" className="text-gris hover:text-tinta"><X className="size-5" /></button>} bodyClass="space-y-4 p-4">
      <div className="flex flex-wrap gap-2">
        <a className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-linea px-3 text-[14px]" href={`tel:${lead.phone.replace(/\s/g, '')}`}><Phone className="size-4" />{lead.phone}</a>
        {conv && <Button onClick={() => go('/bandeja?c=' + conv.id)}><MessageCircle className="size-4" />Conversación</Button>}
      </div>
      <button onClick={() => openVehicle(v.id)} className="flex w-full items-center gap-3 rounded-[8px] border border-linea p-3 text-left hover:border-gris-2">
        <CarFront className="size-5 text-gris" /><span className="flex-1"><span className="font-medium">{v.brand} {v.model} {v.version}</span><span className="block text-[13px] text-gris">{v.year} · {usd(v.priceUSD)}</span></span>
      </button>
      <div>
        <div className="mb-1.5 text-[13px] font-medium text-gris">Etapa</div>
        <div className="flex flex-wrap gap-1.5">
          {(['nuevo', 'contactado', 'prueba', 'negociacion', 'cerrado', 'perdido'] as LeadStage[]).map((st) => (
            <button key={st} onClick={() => moveLead(lead.id, st)} aria-pressed={lead.stage === st}
              className={cx('h-8 rounded-full border px-3 text-[13.5px]', lead.stage === st ? (st === 'cerrado' ? 'border-ok bg-ok text-white' : 'border-patente bg-patente-claro text-patente') : 'border-linea hover:border-gris-2')}>{STAGE_LABEL[st]}</button>
          ))}
        </div>
        {lead.stage === 'cerrado' && <p className="mt-2 text-[13.5px] text-ok">Vendido. La unidad pasó a la zona de entregas del patio.</p>}
      </div>
      <div className="rounded-[8px] bg-hormigon/60 p-3">
        <div className="flex items-center gap-2 font-medium"><CalendarPlus className="size-4" />Prueba de manejo</div>
        {drive ? <p className="mt-1 text-[14px] text-gris">Hoy a las {drive.time}, {drive.status}.</p> : (
          <div className="mt-2 flex gap-2">
            <select aria-label="Hora" className={cx(inputCls, 'w-auto')} value={time} onChange={(e) => setTime(e.target.value)}>{['10:30', '12:00', '14:00', '16:00', '18:00'].map((t) => <option key={t}>{t}</option>)}</select>
            <Button variant="primary" onClick={() => scheduleDrive(lead.id, time)}>Agendar para hoy</Button>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => go('/financiacion?l=' + lead.id)}><Banknote className="size-4" />Simular cuotas</Button>
        <Button onClick={() => go(trade ? '/tasaciones?t=' + trade.id : '/tasaciones?nueva=1')}><ClipboardCheck className="size-4" />{trade ? 'Ver tasación' : 'Tasar usado'}</Button>
      </div>
      {lead.tradeIn && <p className="text-[13.5px] text-gris">Entrega en parte de pago: {lead.tradeIn}.</p>}
    </Panel>
  );
}

function NewLead({ onDone, onCancel }: { onDone: (id: string) => void; onCancel: () => void }) {
  const vehicles = useStore((s) => s.vehicles.filter((v) => v.status !== 'entrega'));
  const [f, setF] = useState({ name: '', phone: '', source: 'Showroom' as Source, vehicleId: vehicles[0]?.id ?? '', seller: SELLERS[0] as string });
  const ok = f.name.trim().length > 1 && f.vehicleId;
  return (
    <Panel className="h-fit" title="Cargar consulta" sub="Para quien entra al showroom o llama por teléfono" action={<button onClick={onCancel} aria-label="Cancelar" className="text-gris"><X className="size-5" /></button>} bodyClass="p-4">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (ok) onDone(addLead({ ...f, name: f.name.trim() })); }}>
        <Field label="Nombre y apellido"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></Field>
        <Field label="Celular"><input className={inputCls} inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="09x xxx xxx" /></Field>
        <Field label="Auto que le interesa"><select className={inputCls} value={f.vehicleId} onChange={(e) => setF({ ...f, vehicleId: e.target.value })}>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.brand} {v.model} {v.year} ({usd(v.priceUSD)})</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Cómo llegó"><select className={inputCls} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value as Source })}>{SOURCES.map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Vendedor"><select className={inputCls} value={f.seller} onChange={(e) => setF({ ...f, seller: e.target.value })}>{SELLERS.map((s) => <option key={s}>{s}</option>)}</select></Field>
        </div>
        <Button type="submit" variant="primary" disabled={!ok} className="w-full">Guardar consulta</Button>
      </form>
    </Panel>
  );
}
