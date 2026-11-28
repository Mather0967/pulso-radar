import { useMemo, useState } from 'react';
import { installment } from '../logic';
import { useRoute } from '../router';
import { requestFinance, useStore } from '../store';
import { Button, Chip, Field, PageHead, Panel, cx, inputCls, usd } from '../ui/kit';

const TERMS = [12, 24, 36, 48, 60];

export function Financiacion() {
  const { query } = useRoute();
  const leads = useStore((s) => s.leads.filter((l) => !['perdido', 'cerrado'].includes(l.stage)));
  const vehicles = useStore((s) => s.vehicles);
  const requests = useStore((s) => s.finance);
  const allLeads = useStore((s) => s.leads);
  const [leadId, setLeadId] = useState(query.get('l') ?? leads[0]?.id ?? '');
  const lead = allLeads.find((l) => l.id === leadId);
  const v = vehicles.find((x) => x.id === lead?.vehicleId);
  const price = v?.priceUSD ?? 20000;
  const [downPct, setDown] = useState(40);
  const [months, setMonths] = useState(48);
  const [rate, setRate] = useState(9.5);

  const down = Math.round((price * downPct) / 100 / 100) * 100;
  const principal = price - down;
  const fee = useMemo(() => installment(principal, rate, months), [principal, rate, months]);
  const sent = requests.some((r) => r.leadId === leadId && r.status === 'en análisis');

  return (
    <div>
      <PageHead title="Financiación" sub="Simulá la cuota frente al cliente y mandá la solicitud. Las tasas son de ejemplo hasta conectar con un banco o financiera." />
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Panel title="Simulador" bodyClass="space-y-4 p-4">
          <Field label="Cliente"><select className={inputCls} value={leadId} onChange={(e) => setLeadId(e.target.value)}>{leads.map((l) => { const lv = vehicles.find((x) => x.id === l.vehicleId)!; return <option key={l.id} value={l.id}>{l.name} ({lv.brand} {lv.model})</option>; })}</select></Field>
          <Field label={`Entrega: ${downPct} % (${usd(down)})`}><input type="range" min={20} max={80} step={5} value={downPct} onChange={(e) => setDown(Number(e.target.value))} className="w-full accent-[#1d3f9e]" /></Field>
          <div>
            <span className="mb-1 block text-[13px] font-medium text-gris">Plazo</span>
            <div className="flex flex-wrap gap-1.5">{TERMS.map((t) => <button key={t} aria-pressed={months === t} onClick={() => setMonths(t)} className={cx('h-9 rounded-[8px] border px-3 text-[14px]', months === t ? 'border-patente bg-patente text-white' : 'border-linea hover:border-gris-2')}>{t} cuotas</button>)}</div>
          </div>
          <Field label={`Tasa anual en dólares: ${rate.toLocaleString('es-UY')} %`}><input type="range" min={6} max={16} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-[#1d3f9e]" /></Field>
        </Panel>

        <Panel bodyClass="">
          <div className="on-dark asfalto rounded-t-chapa p-6 text-white">
            <div className="text-white/60">{v ? `${v.brand} ${v.model} ${v.year}, ${usd(v.priceUSD)}` : 'Elegí un cliente'}</div>
            <div className="mt-3 flex items-baseline gap-2"><span className="display tnum text-[56px] font-semibold leading-none">{usd(fee)}</span><span className="text-white/60">por mes</span></div>
            <div className="mt-1 text-white/60">{months} cuotas fijas, después de entregar {usd(down)}</div>
          </div>
          <dl className="space-y-1.5 p-4 text-[14.5px]">
            <div className="flex justify-between"><dt className="text-gris">Monto a financiar</dt><dd className="tnum">{usd(principal)}</dd></div>
            <div className="flex justify-between"><dt className="text-gris">Total en cuotas</dt><dd className="tnum">{usd(fee * months)}</dd></div>
            <div className="flex justify-between"><dt className="text-gris">Intereses</dt><dd className="tnum">{usd(fee * months - principal)}</dd></div>
          </dl>
          <div className="border-t border-linea p-4">
            <Button variant="primary" className="w-full" disabled={!lead || sent} onClick={() => lead && requestFinance(lead.id, principal, months)}>{sent ? 'Solicitud enviada, en análisis' : 'Enviar solicitud de crédito'}</Button>
          </div>
        </Panel>
      </div>

      <Panel className="mt-5" title="Solicitudes">
        <ul className="divide-y divide-linea">
          {requests.map((r) => { const l = allLeads.find((x) => x.id === r.leadId); return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3"><div className="flex-1"><div className="font-medium">{l?.name}</div><div className="text-[13px] text-gris">{usd(r.amountUSD)} en {r.months} cuotas · {r.lender}</div></div>
              <Chip className={r.status === 'aprobada' ? 'bg-ok-claro text-ok' : r.status === 'observada' ? 'bg-alto-claro text-alto' : 'bg-senal-claro text-[#8a5a00]'}>{r.status}</Chip></li>
          ); })}
        </ul>
      </Panel>
    </div>
  );
}
