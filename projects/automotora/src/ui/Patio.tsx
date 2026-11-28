import { Clock3 } from 'lucide-react';
import { useState } from 'react';
import { SPOTS } from '../data';
import { openVehicle } from '../router';
import { STATUS_LABEL, useStore } from '../store';
import type { Vehicle, VehicleStatus } from '../types';
import { CarTop, STATUS_STYLE, cx, kmFmt, usd } from './kit';

type Focus = VehicleStatus | 'quietos' | null;

/**
 * El predio visto desde arriba: showroom con los 0 km, el patio de usados en dos filas a los lados del pasillo,
 * preparación (taller) y entregas. Cada auto ocupa su lugar real con su color real.
 * Un auto en prueba de manejo deja el lugar marcado y vacío: salió a la calle.
 */
export function Patio({ compact = false, initialFocus = null }: { compact?: boolean; initialFocus?: Focus }) {
  const vehicles = useStore((s) => s.vehicles);
  const [focus, setFocus] = useState<Focus>(initialFocus);
  const bySpot = new Map(vehicles.map((v) => [v.spot, v]));
  const count = (st: VehicleStatus) => vehicles.filter((v) => v.status === st).length;
  const quietos = vehicles.filter((v) => v.status === 'disponible' && v.daysInStock >= 60).length;
  const dim = (v?: Vehicle) => !!focus && (!v || (focus === 'quietos' ? !(v.status === 'disponible' && v.daysInStock >= 60) : v.status !== focus));

  const legend: { k: Focus; label: string; n: number; dot: string }[] = [
    { k: 'disponible', label: 'Disponibles', n: count('disponible'), dot: STATUS_STYLE.disponible.dot },
    { k: 'reservado', label: 'Reservados', n: count('reservado'), dot: STATUS_STYLE.reservado.dot },
    { k: 'prueba', label: 'En prueba de manejo', n: count('prueba'), dot: STATUS_STYLE.prueba.dot },
    { k: 'preparacion', label: 'En preparación', n: count('preparacion'), dot: STATUS_STYLE.preparacion.dot },
    { k: 'entrega', label: 'Para entregar', n: count('entrega'), dot: STATUS_STYLE.entrega.dot },
    { k: 'quietos', label: 'Más de 60 días', n: quietos, dot: 'bg-alto' },
  ];

  const bay = (spot: string, flip = false, big = false) => {
    const v = bySpot.get(spot);
    const out = v?.status === 'prueba';
    const old = v && v.status === 'disponible' && v.daysInStock >= 60;
    return (
      <div key={spot} className={cx('group relative border-x-2 border-white/90', big ? 'h-[118px] w-[78px]' : 'h-[104px] w-[66px]', flip ? 'border-b-2' : 'border-t-2', dim(v) && 'opacity-25', 'transition-opacity duration-300')}>
        <span className={cx('absolute left-1 text-[10px] font-semibold text-tinta/35', flip ? 'bottom-0.5' : 'top-0.5')}>{spot}</span>
        {v && (
          <button onClick={() => openVehicle(v.id)} aria-label={`${v.brand} ${v.model} ${v.year}, ${STATUS_LABEL[v.status]}, lugar ${spot}`}
            className="absolute inset-0 flex items-center justify-center rounded-[6px] focus-visible:outline-offset-0">
            {out ? (
              <span className="flex h-[80%] w-[70%] flex-col items-center justify-center rounded-[14px] border-2 border-dashed border-senal text-center text-[10.5px] font-semibold leading-tight text-[#7a5000]">En ruta<span className="font-normal">{v.model}</span></span>
            ) : (
              <CarTop color={v.color.hex} body={v.body} className={cx('h-full w-full transition-transform duration-200 group-hover:scale-[1.06]', flip && 'rotate-180')} />
            )}
            {v.status !== 'disponible' && !out && <span className={cx('absolute right-0.5 size-3 rounded-full ring-2 ring-white', STATUS_STYLE[v.status].dot, flip ? 'bottom-1' : 'top-1')} />}
            {old && <span className={cx('absolute right-0 flex items-center gap-0.5 rounded-full bg-alto px-1 text-[10px] font-semibold text-white', flip ? 'bottom-1' : 'top-1')}><Clock3 className="size-2.5" />{v.daysInStock}</span>}
          </button>
        )}
        {v && !compact && (
          <span role="tooltip" className={cx('pointer-events-none absolute left-1/2 z-10 w-[190px] -translate-x-1/2 rounded-[8px] bg-asfalto px-3 py-2 text-[12.5px] leading-snug text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-within:opacity-100', flip ? 'top-full mt-1' : 'bottom-full mb-1')}>
            <b className="block text-[13.5px]">{v.brand} {v.model} {v.year}</b>{v.plate} · {kmFmt(v.km)}<br />{usd(v.priceUSD)} · {STATUS_LABEL[v.status]}
          </span>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Resaltar en el patio">
        {legend.map((l) => (
          <button key={l.k} onClick={() => setFocus(focus === l.k ? null : l.k)} aria-pressed={focus === l.k}
            className={cx('flex h-8 items-center gap-2 rounded-full border px-3 text-[13.5px] transition-colors', focus === l.k ? 'border-tinta bg-tinta text-white' : 'border-linea bg-chapa hover:border-gris-2')}>
            <span className={cx('size-2.5 rounded-full', l.dot)} />{l.label}<span className="tnum font-semibold">{l.n}</span>
          </button>
        ))}
      </div>

      <div className="scroll-thin overflow-x-auto rounded-[10px] border border-linea">
        <div className="patio-floor relative flex min-w-[1010px] gap-0 p-4 pb-0">
          {/* Showroom vidriado */}
          <div className="showroom-floor mr-4 rounded-t-[8px] border-2 border-b-0 border-[#9fb3d9] px-3 pb-3 pt-2">
            <div className="mb-1 flex items-baseline justify-between"><span className="display text-[14px] font-semibold text-patente">Showroom</span><span className="text-[11.5px] text-gris">0 km</span></div>
            <div className="grid grid-cols-3 gap-x-1.5">{SPOTS.showroom.slice(0, 3).map((s) => bay(s, false, true))}</div>
            <div className="mt-3 grid grid-cols-3 gap-x-1.5">{SPOTS.showroom.slice(3).map((s) => bay(s, true, true))}</div>
          </div>

          {/* Patio de usados: fila A, pasillo, fila B */}
          <div className="flex-1">
            <div className="mb-1 flex items-baseline justify-between"><span className="display text-[14px] font-semibold text-tinta/70">Patio de usados</span></div>
            <div className="flex">{SPOTS.patioA.map((s) => bay(s))}</div>
            <div className="relative my-1 flex h-[38px] items-center justify-center">
              <span className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-white/80" />
              <span className="relative rounded bg-[#cfd3cd] px-2 text-[11.5px] text-tinta/50">Pasillo de circulación</span>
            </div>
            <div className="flex">{SPOTS.patioB.map((s) => bay(s, true))}</div>
          </div>

          {/* Preparación y entregas */}
          <div className="ml-4 flex flex-col gap-3">
            <div className="rounded-[8px] bg-[#c3c8c1] px-2 pb-2 pt-1.5">
              <div className="mb-1 display text-[14px] font-semibold text-tinta/70">Preparación</div>
              <div className="flex">{SPOTS.prep.map((s) => bay(s))}</div>
            </div>
            <div className="rounded-[8px] bg-[#e7ecf7] px-2 pb-2 pt-1.5">
              <div className="mb-1 display text-[14px] font-semibold text-patente">Entregas</div>
              <div className="flex">{SPOTS.delivery.map((s) => bay(s, true))}</div>
            </div>
          </div>
        </div>
        {/* Vereda y avenida con el portón de entrada */}
        <div className="relative h-[34px] min-w-[1010px] bg-asfalto-2">
          <span className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-senal/60" />
          <span className="absolute left-[46%] top-0 h-2 w-[110px] bg-[#cfd3cd]" />
          <span className="absolute left-4 top-1/2 -translate-y-1/2 rounded bg-asfalto-2 px-2 text-[12px] text-white/60">Av. Italia</span>
          <span className="absolute left-[46%] top-1/2 ml-[18px] -translate-y-1/2 rounded bg-asfalto-2 px-2 text-[11.5px] text-white/50">Portón</span>
        </div>
      </div>
    </div>
  );
}
