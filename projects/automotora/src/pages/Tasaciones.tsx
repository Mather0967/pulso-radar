import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { tradeInOffer } from '../logic';
import { useRoute } from '../router';
import { addAppraisal, offerAppraisal, setAppraisal, useStore } from '../store';
import type { Appraisal } from '../types';
import { Button, Chip, Field, PageHead, Panel, cx, inputCls, kmFmt, usd } from '../ui/kit';

const STATE_LABEL = ['', 'Para reparar', 'Con detalles', 'Bueno', 'Muy bueno', 'Impecable'];
const TONE: Record<Appraisal['status'], string> = { pendiente: 'bg-senal-claro text-[#8a5a00]', ofertada: 'bg-patente-claro text-patente', aceptada: 'bg-ok-claro text-ok', rechazada: 'bg-hormigon text-gris' };

export function Tasaciones() {
  const { query } = useRoute();
  const list = useStore((s) => s.appraisals);
  const [sel, setSel] = useState<string | null>(query.get('t') ?? list.find((a) => a.status === 'pendiente')?.id ?? null);
  const [creating, setCreating] = useState(query.get('nueva') === '1');
  useEffect(() => { if (query.get('nueva') === '1') setCreating(true); if (query.get('t')) setSel(query.get('t')); }, [query]);
  const a = list.find((x) => x.id === sel);

  return (
    <div>
      <PageHead title="Tasaciones" sub="Usados que los clientes quieren entregar en parte de pago. La oferta descuenta preparación y kilometraje por encima de lo normal." actions={<Button variant="primary" onClick={() => setCreating(true)}>Nueva tasación</Button>} />
      <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
        <Panel bodyClass="">
          <ul className="divide-y divide-linea">
            {list.map((x) => (
              <li key={x.id}><button onClick={() => { setSel(x.id); setCreating(false); }} aria-current={sel === x.id} className={cx('flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left', sel === x.id && !creating ? 'bg-patente-claro' : 'hover:bg-hormigon/40')}>
                <div className="min-w-0 flex-1"><div className="font-medium">{x.vehicle} {x.year}</div><div className="text-[13px] text-gris">{x.client} · {kmFmt(x.km)} · {STATE_LABEL[x.state].toLowerCase()}</div></div>
                <span className="tnum text-right text-[14px]">{x.offerUSD ? usd(x.offerUSD) : <span className="text-gris-2">sin oferta</span>}</span>
                <Chip className={TONE[x.status]}>{x.status}</Chip>
              </button></li>
            ))}
          </ul>
        </Panel>
        {creating ? <NewAppraisal onDone={(id) => { setCreating(false); setSel(id); }} onCancel={() => setCreating(false)} /> : a ? <Offer a={a} /> : <Panel bodyClass="p-6 text-center text-gris">Elegí una tasación para armar la oferta.</Panel>}
      </div>
    </div>
  );
}

function Offer({ a }: { a: Appraisal }) {
  const calc = tradeInOffer(a.marketUSD, a.year, a.km, a.state);
  const [val, setVal] = useState(String(a.offerUSD ?? calc));
  useEffect(() => { setVal(String(a.offerUSD ?? calc)); }, [a.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const age = Math.max(1, 2026 - a.year);
  return (
    <Panel className="h-fit" title={`${a.vehicle} ${a.year}`} sub={`De ${a.client}`} bodyClass="space-y-4 p-4">
      <dl className="space-y-1.5 text-[14.5px]">
        <Row k="Valor de mercado (publicaciones similares)" v={usd(a.marketUSD)} />
        <Row k="Margen de reventa (12 %)" v={'− ' + usd(a.marketUSD * 0.12)} />
        <Row k={`Preparación estimada (${STATE_LABEL[a.state].toLowerCase()})`} v={'− ' + usd([0, 2200, 1400, 800, 450, 250][a.state])} />
        <Row k={`Kilómetros de más (${kmFmt(Math.max(0, a.km - age * 15000))})`} v={'− ' + usd(Math.max(0, a.km - age * 15000) * 0.02)} />
        <div className="flex justify-between border-t border-linea pt-2 font-semibold"><dt>Oferta sugerida</dt><dd className="display tnum text-[22px]">{usd(calc)}</dd></div>
      </dl>
      {a.status === 'pendiente' || a.status === 'ofertada' ? (
        <>
          <Field label="Oferta al cliente (U$S)"><input className={inputCls} inputMode="numeric" value={val} onChange={(e) => setVal(e.target.value.replace(/\D/g, ''))} /></Field>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" disabled={!val} onClick={() => offerAppraisal(a.id, Number(val))}>{a.status === 'ofertada' ? 'Actualizar oferta' : 'Enviar oferta'}</Button>
            {a.status === 'ofertada' && <><Button onClick={() => setAppraisal(a.id, 'aceptada')}>Aceptó</Button><Button variant="quiet" onClick={() => setAppraisal(a.id, 'rechazada')}>No aceptó</Button></>}
          </div>
        </>
      ) : <p className="text-[14px] text-gris">Oferta {a.status}: {usd(a.offerUSD ?? 0)}.</p>}
    </Panel>
  );
}
const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-3"><dt className="text-gris">{k}</dt><dd className="tnum shrink-0">{v}</dd></div>;

function NewAppraisal({ onDone, onCancel }: { onDone: (id: string) => void; onCancel: () => void }) {
  const [f, setF] = useState({ client: '', vehicle: '', year: '2019', km: '', state: 4, market: '' });
  const ok = f.client.trim() && f.vehicle.trim() && Number(f.market) > 0 && f.km !== '';
  return (
    <Panel className="h-fit" title="Nueva tasación" action={<button onClick={onCancel} aria-label="Cancelar" className="text-gris"><X className="size-5" /></button>} bodyClass="p-4">
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (ok) onDone(addAppraisal({ client: f.client.trim(), vehicle: f.vehicle.trim(), year: Number(f.year), km: Number(f.km), state: f.state as 1 | 2 | 3 | 4 | 5, marketUSD: Number(f.market) })); }}>
        <Field label="Cliente"><input className={inputCls} value={f.client} onChange={(e) => setF({ ...f, client: e.target.value })} autoFocus /></Field>
        <Field label="Marca y modelo"><input className={inputCls} placeholder="Ej.: Volkswagen Gol Trend" value={f.vehicle} onChange={(e) => setF({ ...f, vehicle: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Año"><input className={inputCls} inputMode="numeric" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></Field>
          <Field label="Kilómetros"><input className={inputCls} inputMode="numeric" value={f.km} onChange={(e) => setF({ ...f, km: e.target.value.replace(/\D/g, '') })} /></Field>
        </div>
        <Field label={`Estado: ${STATE_LABEL[f.state].toLowerCase()}`}><input type="range" min={1} max={5} value={f.state} onChange={(e) => setF({ ...f, state: Number(e.target.value) })} className="w-full accent-[#1d3f9e]" /></Field>
        <Field label="Valor de mercado (U$S)" hint="Promedio de publicaciones del mismo año y kilometraje parecido"><input className={inputCls} inputMode="numeric" value={f.market} onChange={(e) => setF({ ...f, market: e.target.value.replace(/\D/g, '') })} /></Field>
        <Button type="submit" variant="primary" disabled={!ok} className="w-full">Calcular oferta</Button>
      </form>
    </Panel>
  );
}
