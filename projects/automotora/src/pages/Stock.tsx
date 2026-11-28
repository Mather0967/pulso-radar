import { LayoutGrid, List } from 'lucide-react';
import { useMemo, useState } from 'react';
import { margin } from '../logic';
import { openVehicle, useRoute } from '../router';
import { STATUS_LABEL, useStore } from '../store';
import { CarTop, Chip, PageHead, Panel, Plate, STATUS_STYLE, cx, inputCls, kmFmt, usd } from '../ui/kit';
import { Patio } from '../ui/Patio';

type Sort = 'dias' | 'precio' | 'margen' | 'visitas';

export function Stock() {
  const { query } = useRoute();
  const vehicles = useStore((s) => s.vehicles);
  const leads = useStore((s) => s.leads);
  const [view, setView] = useState<'patio' | 'lista'>(query.get('f') === 'quietos' ? 'lista' : 'patio');
  const [q, setQ] = useState('');
  const [cond, setCond] = useState<'todos' | '0 km' | 'Usado'>('todos');
  const [onlyStale, setOnlyStale] = useState(query.get('f') === 'quietos');
  const [sort, setSort] = useState<Sort>('dias');

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return vehicles
      .filter((v) => cond === 'todos' || v.condition === cond)
      .filter((v) => !onlyStale || (v.status === 'disponible' && v.daysInStock >= 60))
      .filter((v) => !n || `${v.brand} ${v.model} ${v.version} ${v.plate} ${v.year}`.toLowerCase().includes(n))
      .sort((a, b) => sort === 'dias' ? b.daysInStock - a.daysInStock : sort === 'precio' ? b.priceUSD - a.priceUSD : sort === 'margen' ? margin(b) - margin(a) : b.views7d - a.views7d);
  }, [vehicles, q, cond, onlyStale, sort]);

  const capital = vehicles.filter((v) => v.status !== 'entrega').reduce((a, v) => a + v.costUSD + v.prepUSD, 0);
  const avgDays = Math.round(vehicles.filter((v) => v.condition === 'Usado').reduce((a, v) => a + v.daysInStock, 0) / Math.max(1, vehicles.filter((v) => v.condition === 'Usado').length));

  return (
    <div>
      <PageHead title="Patio y stock" sub={`${vehicles.length} unidades, ${usd(capital)} invertidos. Los usados pasan en promedio ${avgDays} días en el patio.`}
        actions={
          <div className="flex rounded-[8px] border border-linea bg-chapa p-0.5" role="group" aria-label="Vista">
            {([['patio', 'Patio', LayoutGrid], ['lista', 'Lista', List]] as const).map(([k, l, I]) => (
              <button key={k} onClick={() => setView(k)} aria-pressed={view === k} className={cx('flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-[14px]', view === k ? 'bg-asfalto text-white' : 'text-gris')}><I className="size-4" />{l}</button>
            ))}
          </div>
        } />

      {view === 'patio' ? (
        <Panel bodyClass="p-4"><Patio initialFocus={onlyStale ? 'quietos' : null} /></Panel>
      ) : (
        <Panel bodyClass="">
          <div className="flex flex-wrap items-center gap-2 border-b border-linea p-3">
            <input className={cx(inputCls, 'max-w-[280px]')} placeholder="Marca, modelo o patente" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar unidad" />
            <select className={cx(inputCls, 'w-auto')} value={cond} onChange={(e) => setCond(e.target.value as typeof cond)} aria-label="Condición">
              <option value="todos">0 km y usados</option><option value="0 km">Solo 0 km</option><option value="Usado">Solo usados</option>
            </select>
            <select className={cx(inputCls, 'w-auto')} value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Ordenar">
              <option value="dias">Más días en stock primero</option><option value="precio">Mayor precio</option><option value="margen">Mayor margen</option><option value="visitas">Más visitas</option>
            </select>
            <label className="ml-1 flex items-center gap-2 text-[14px]"><input type="checkbox" checked={onlyStale} onChange={(e) => setOnlyStale(e.target.checked)} className="size-4 accent-[#1d3f9e]" />Solo más de 60 días</label>
          </div>
          {rows.length === 0 ? <p className="p-8 text-center text-gris">Ninguna unidad coincide. Quitá un filtro para ver más.</p> : (
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-[14.5px]">
                <thead className="text-[13px] text-gris"><tr className="border-b border-linea">
                  <th className="px-4 py-2 font-medium">Unidad</th><th className="px-2 py-2 font-medium">Patente</th><th className="px-2 py-2 font-medium">Estado</th>
                  <th className="px-2 py-2 text-right font-medium">Precio</th><th className="px-2 py-2 text-right font-medium">Margen</th><th className="px-2 py-2 text-right font-medium">Días</th><th className="px-2 py-2 text-right font-medium">Visitas 7 d</th><th className="px-4 py-2 text-right font-medium">Interesados</th>
                </tr></thead>
                <tbody className="divide-y divide-linea">
                  {rows.map((v) => (
                    <tr key={v.id} className="cursor-pointer hover:bg-hormigon/40" onClick={() => openVehicle(v.id)}>
                      <td className="px-4 py-2"><button className="flex items-center gap-3 text-left" onClick={(e) => { e.stopPropagation(); openVehicle(v.id); }}>
                        <CarTop color={v.color.hex} body={v.body} className="size-11 -rotate-90" />
                        <span><span className="font-medium">{v.brand} {v.model}</span><span className="block text-[13px] text-gris">{v.version} · {v.year} · {kmFmt(v.km)}</span></span>
                      </button></td>
                      <td className="px-2"><Plate plate={v.plate} size="sm" /></td>
                      <td className="px-2"><Chip className={STATUS_STYLE[v.status].chip}>{STATUS_LABEL[v.status]}</Chip></td>
                      <td className="tnum px-2 text-right font-medium">{usd(v.priceUSD)}</td>
                      <td className="tnum px-2 text-right">{usd(margin(v))}</td>
                      <td className={cx('tnum px-2 text-right', v.daysInStock >= 60 && 'font-semibold text-alto')}>{v.daysInStock}</td>
                      <td className="tnum px-2 text-right">{v.published ? v.views7d : <span className="text-gris-2">sin publicar</span>}</td>
                      <td className="tnum px-4 text-right">{leads.filter((l) => l.vehicleId === v.id && !['perdido', 'cerrado'].includes(l.stage)).length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </div>
  );
}
