import { AnimatePresence, motion } from 'motion/react';
import { Eye, MapPin, TrendingDown, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { margin, suggestedPrice } from '../logic';
import { go, openVehicle, useSheet } from '../router';
import { markStep, setPrice, setVehicleStatus, STAGE_LABEL, STATUS_LABEL, useStore } from '../store';
import { Button, CarTop, Chip, Plate, STATUS_STYLE, kmFmt, usd, inputCls, cx } from './kit';

/** Ficha lateral de una unidad: lo que el vendedor necesita frente al cliente y lo que el encargado mira (margen, días, consultas). */
export function VehicleSheet() {
  const id = useSheet();
  const v = useStore((s) => s.vehicles.find((x) => x.id === id));
  const leads = useStore((s) => s.leads.filter((l) => l.vehicleId === id));
  const [price, setP] = useState('');

  useEffect(() => {
    if (!v) return;
    setP(String(v.priceUSD));
    if (v.id === 'v21' && v.status === 'disponible') markStep('vio-yaris');
    const k = (e: KeyboardEvent) => e.key === 'Escape' && openVehicle(null);
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [v?.id, v?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const sug = v ? suggestedPrice(v) : 0;
  return (
    <AnimatePresence>
      {v && (
        <>
          <motion.button aria-label="Cerrar ficha" className="fixed inset-0 z-50 bg-asfalto/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => openVehicle(null)} />
          <motion.aside role="dialog" aria-modal aria-label={`${v.brand} ${v.model}`} className="scroll-thin fixed inset-y-0 right-0 z-50 w-full max-w-[460px] overflow-y-auto bg-chapa shadow-2xl"
            initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
            <div className="showroom-floor relative flex h-[200px] items-center justify-center border-b border-linea">
              <CarTop color={v.color.hex} body={v.body} className="h-[180px] -rotate-90" />
              <button onClick={() => openVehicle(null)} aria-label="Cerrar" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-chapa shadow"><X className="size-4" /></button>
              <div className="absolute bottom-3 left-4"><Plate plate={v.plate} size="lg" /></div>
            </div>
            <div className="space-y-5 p-5">
              <div>
                <div className="flex items-center gap-2"><Chip className={STATUS_STYLE[v.status].chip}>{STATUS_LABEL[v.status]}</Chip><span className="flex items-center gap-1 text-[13px] text-gris"><MapPin className="size-3.5" />Lugar {v.spot}</span></div>
                <h2 className="mt-2 text-[28px] font-semibold leading-none">{v.brand} {v.model}</h2>
                <p className="mt-1 text-gris">{v.version} · {v.year} · {kmFmt(v.km)} · {v.fuel} · {v.gearbox} · {v.color.name}</p>
              </div>
              <dl className="grid grid-cols-3 border-y border-linea py-3 text-center">
                <div><dt className="text-[12.5px] text-gris">Precio</dt><dd className="display tnum text-[22px] font-semibold">{usd(v.priceUSD)}</dd></div>
                <div className="border-x border-linea"><dt className="text-[12.5px] text-gris">En stock</dt><dd className={cx('display tnum text-[22px] font-semibold', v.daysInStock >= 60 && 'text-alto')}>{v.daysInStock} días</dd></div>
                <div><dt className="text-[12.5px] text-gris">Margen</dt><dd className="display tnum text-[22px] font-semibold">{usd(margin(v))}</dd></div>
              </dl>
              <div className="text-[13.5px] text-gris">Costo {usd(v.costUSD)} + preparación {usd(v.prepUSD)}. <span className="inline-flex items-center gap-1"><Eye className="size-3.5" />{v.views7d} visitas a la publicación en 7 días{!v.published && ' (sin publicar)'}.</span></div>

              {v.status === 'disponible' && v.daysInStock >= 60 && (
                <div className="rounded-[10px] border border-senal bg-senal-claro p-4">
                  <div className="flex items-center gap-2 font-semibold"><TrendingDown className="size-4" />Lleva {v.daysInStock} días en el patio</div>
                  <p className="mt-1 text-[14px] text-[#6d4800]">Precio sugerido {usd(sug)}: deja {usd(sug - v.costUSD - v.prepUSD)} de margen. Las publicaciones se actualizan al aplicar.</p>
                  <Button variant="signal" className="mt-3" onClick={() => setPrice(v.id, sug)}>Aplicar {usd(sug)}</Button>
                </div>
              )}

              <div>
                <h3 className="mb-2 text-[16px] font-semibold">Precio de venta</h3>
                <div className="flex gap-2">
                  <input aria-label="Precio en dólares" inputMode="numeric" className={inputCls} value={price} onChange={(e) => setP(e.target.value.replace(/\D/g, ''))} />
                  <Button variant="primary" disabled={!price || Number(price) === v.priceUSD} onClick={() => setPrice(v.id, Number(price))}>Guardar precio</Button>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[16px] font-semibold">Estado</h3>
                <div className="flex flex-wrap gap-2">
                  {(['disponible', 'reservado', 'preparacion'] as const).map((st) => (
                    <button key={st} onClick={() => setVehicleStatus(v.id, st)} aria-pressed={v.status === st}
                      className={cx('h-8 rounded-full border px-3 text-[13.5px]', v.status === st ? 'border-patente bg-patente-claro text-patente' : 'border-linea hover:border-gris-2')}>{STATUS_LABEL[st]}</button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-[16px] font-semibold">Interesados ({leads.length})</h3>
                {leads.length === 0 ? <p className="text-[14px] text-gris">Nadie consultó por esta unidad todavía.</p> : (
                  <ul className="divide-y divide-linea rounded-[10px] border border-linea">
                    {leads.map((l) => (
                      <li key={l.id}><button className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-hormigon/50" onClick={() => { openVehicle(null); go('/consultas?l=' + l.id); }}>
                        <span><span className="font-medium">{l.name}</span><span className="block text-[13px] text-gris">{l.source} · {l.seller}</span></span>
                        <Chip className="bg-hormigon text-gris">{STAGE_LABEL[l.stage]}</Chip>
                      </button></li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
