import { margin } from '../logic';
import { useStore } from '../store';
import type { Source } from '../types';
import { PageHead, Panel, usd } from '../ui/kit';

const SOURCES: Source[] = ['MercadoLibre', 'Instagram', 'WhatsApp', 'Web', 'Showroom', 'Referido'];

export function Numeros() {
  const sales = useStore((s) => s.sales);
  const leads = useStore((s) => s.leads);
  const vehicles = useStore((s) => s.vehicles);
  const cur = sales[sales.length - 1];
  const max = Math.max(...sales.map((m) => m.units));
  const buckets = [['0 a 30 días', 0, 30], ['31 a 60 días', 31, 60], ['61 a 90 días', 61, 90], ['Más de 90', 91, 9999]] as const;
  const stock = vehicles.filter((v) => v.status !== 'entrega');

  return (
    <div>
      <PageHead title="Números del mes" sub="Noviembre hasta hoy. Ventas, margen y cuánto tiempo pasa cada auto en el patio." />
      <div className="grid gap-4 md:grid-cols-3">
        {[['Unidades vendidas', String(cur.units)], ['Facturación', usd(cur.revenueUSD)], ['Margen bruto', usd(cur.marginUSD)]].map(([k, val]) => (
          <Panel key={k} bodyClass="p-4"><div className="text-[13.5px] text-gris">{k}</div><div className="display tnum mt-1 text-[32px] font-semibold leading-none">{val}</div></Panel>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Panel title="Unidades vendidas por mes" bodyClass="p-4">
          <div className="flex h-[190px] items-end gap-3" role="img" aria-label={sales.map((m) => `${m.month}: ${m.units}`).join(', ')}>
            {sales.map((m, i) => (
              <div key={m.month} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="tnum text-[13px] font-medium">{m.units}</span>
                <div className={i === sales.length - 1 ? 'w-full rounded-t-[4px] bg-patente' : 'w-full rounded-t-[4px] bg-[#b7c3de]'} style={{ height: `${(m.units / max) * 140}px` }} />
                <span className="text-[13px] text-gris">{m.month}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Días en stock" sub="Unidades en el predio por antigüedad" bodyClass="space-y-3 p-4">
          {buckets.map(([label, a, b]) => {
            const n = stock.filter((v) => v.daysInStock >= a && v.daysInStock <= b);
            return (
              <div key={label}>
                <div className="mb-1 flex justify-between text-[14px]"><span>{label}</span><span className="tnum text-gris">{n.length} unidades · {usd(n.reduce((s, v) => s + v.costUSD, 0))}</span></div>
                <div className="h-2.5 rounded-full bg-hormigon"><div className={a > 60 ? 'h-full rounded-full bg-alto' : 'h-full rounded-full bg-patente'} style={{ width: `${(n.length / stock.length) * 100}%` }} /></div>
              </div>
            );
          })}
        </Panel>

        <Panel title="De dónde vienen las consultas" sub="Consultas y ventas por canal" bodyClass="">
          <table className="w-full text-[14.5px]">
            <thead className="text-[13px] text-gris"><tr className="border-b border-linea"><th className="px-4 py-2 text-left font-medium">Canal</th><th className="px-2 py-2 text-right font-medium">Consultas</th><th className="px-4 py-2 text-right font-medium">Vendidos</th></tr></thead>
            <tbody className="divide-y divide-linea">
              {SOURCES.map((src) => { const ls = leads.filter((l) => l.source === src); return (
                <tr key={src}><td className="px-4 py-2">{src}</td><td className="tnum px-2 text-right">{ls.length}</td><td className="tnum px-4 text-right">{ls.filter((l) => l.stage === 'cerrado').length}</td></tr>
              ); })}
            </tbody>
          </table>
        </Panel>

        <Panel title="Mayor margen en el patio" bodyClass="">
          <ul className="divide-y divide-linea">
            {[...stock].sort((a, b) => margin(b) - margin(a)).slice(0, 5).map((v) => (
              <li key={v.id} className="flex justify-between px-4 py-2.5 text-[14.5px]"><span>{v.brand} {v.model} {v.year}</span><span className="tnum font-medium">{usd(margin(v))}</span></li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
