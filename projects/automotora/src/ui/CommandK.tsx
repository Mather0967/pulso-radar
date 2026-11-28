import { CarFront, CornerDownLeft, Search, User } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { go, openVehicle } from '../router';
import { useStore } from '../store';
import { cx, usd } from './kit';

const ROUTES = [
  ['Hoy', '/'], ['Consultas', '/consultas'], ['Bandeja', '/bandeja'], ['Pruebas de manejo', '/agenda'], ['Patio y stock', '/stock'],
  ['Tasaciones', '/tasaciones'], ['Taller', '/taller'], ['Financiación', '/financiacion'], ['Números del mes', '/numeros'],
  ['Automatizaciones', '/automatizaciones'], ['Recorridos', '/recorridos'], ['Ajustes e integraciones', '/ajustes'],
] as const;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function CommandK({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const vehicles = useStore((s) => s.vehicles);
  const leads = useStore((s) => s.leads);
  useEffect(() => { input.current?.focus(); }, []);

  const items = useMemo(() => {
    const n = norm(q.trim());
    const r = ROUTES.filter(([l]) => !n || norm(l).includes(n)).map(([label, to]) => ({ key: to, label, hint: 'Ir a', icon: CornerDownLeft, run: () => go(to) }));
    const v = vehicles.filter((x) => n && norm(`${x.brand} ${x.model} ${x.plate} ${x.year}`).includes(n)).map((x) => ({ key: x.id, label: `${x.brand} ${x.model} ${x.year}`, hint: `${x.plate} · ${usd(x.priceUSD)}`, icon: CarFront, run: () => openVehicle(x.id) }));
    const l = leads.filter((x) => n && norm(x.name + ' ' + x.phone).includes(n)).map((x) => ({ key: x.id, label: x.name, hint: x.phone, icon: User, run: () => go('/consultas?l=' + x.id) }));
    return [...v, ...l, ...r].slice(0, 9);
  }, [q, vehicles, leads]);

  const pick = (k: number) => { items[k]?.run(); onClose(); };
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-asfalto/40 px-4 pt-[12vh]" onMouseDown={onClose}>
      <div role="dialog" aria-label="Buscar" className="w-full max-w-[560px] overflow-hidden rounded-[12px] bg-chapa shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-linea px-4">
          <Search className="size-4 text-gris" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder="Buscá un auto, una patente, un cliente o una pantalla"
            className="h-12 flex-1 bg-transparent outline-none" aria-label="Buscar"
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(items.length - 1, x + 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)); }
              if (e.key === 'Enter') pick(i);
            }} />
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-1.5">
          {items.length === 0 && <li className="px-3 py-6 text-center text-gris">Sin resultados para “{q}”. Probá con la marca o los números de la patente.</li>}
          {items.map((it, k) => (
            <li key={it.key}><button onMouseEnter={() => setI(k)} onClick={() => pick(k)} className={cx('flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-left', k === i && 'bg-patente-claro')}>
              <it.icon className="size-4 text-gris" /><span className="flex-1">{it.label}</span><span className="text-[13px] text-gris">{it.hint}</span>
            </button></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
