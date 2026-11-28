import { SELLERS } from '../data';
import { go } from '../router';
import { useStore } from '../store';
import { Button, PageHead, Panel, cx } from '../ui/kit';
import { DriveAction } from './Hoy';

const START = 9, END = 19;
const pos = (t: string) => { const [h, m] = t.split(':').map(Number); return ((h + m / 60 - START) / (END - START)) * 100; };
const TONE: Record<string, string> = { 'sin confirmar': 'border-senal bg-senal-claro', confirmado: 'border-ok bg-ok-claro', 'en ruta': 'border-senal bg-senal', hecho: 'border-linea bg-hormigon text-gris', 'no vino': 'border-alto bg-alto-claro' };

export function Agenda() {
  const drives = useStore((s) => s.drives);
  const leads = useStore((s) => s.leads);
  const vehicles = useStore((s) => s.vehicles);
  const nowPct = pos(new Date().toTimeString().slice(0, 5));

  return (
    <div>
      <PageHead title="Pruebas de manejo" sub="Cada prueba dura unos 40 minutos. El recordatorio sale solo tres horas antes." actions={<Button variant="primary" onClick={() => go('/consultas')}>Agendar desde una consulta</Button>} />
      <Panel bodyClass="p-4">
        <div className="scroll-thin overflow-x-auto">
          <div className="min-w-[860px]">
            <div className="relative ml-[150px] h-6 text-[12px] text-gris">
              {Array.from({ length: END - START + 1 }, (_, i) => <span key={i} className="absolute -translate-x-1/2" style={{ left: `${(i / (END - START)) * 100}%` }}>{START + i}:00</span>)}
            </div>
            {SELLERS.map((seller) => (
              <div key={seller} className="flex items-center border-t border-linea py-3">
                <div className="w-[150px] shrink-0 pr-3 font-medium">{seller}</div>
                <div className="relative h-14 flex-1 rounded-[8px] bg-hormigon/60">
                  {nowPct > 0 && nowPct < 100 && <span className="absolute inset-y-0 z-10 w-0.5 bg-alto" style={{ left: `${nowPct}%` }} aria-label="Hora actual" />}
                  {drives.filter((d) => d.seller === seller).map((d) => {
                    const l = leads.find((x) => x.id === d.leadId)!; const v = vehicles.find((x) => x.id === d.vehicleId)!;
                    return (
                      <div key={d.id} className={cx('absolute inset-y-1 overflow-hidden rounded-[6px] border-l-4 px-2 py-1 text-[12.5px] leading-tight', TONE[d.status])} style={{ left: `${pos(d.time)}%`, width: `${(40 / 60 / (END - START)) * 100}%`, minWidth: 120 }}>
                        <b>{d.time} {l.name.split(' ')[0]}</b><span className="block truncate">{v.model}, {d.status}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>
      <Panel className="mt-5" title="Lista del día">
        <ul className="divide-y divide-linea">
          {drives.map((d) => {
            const l = leads.find((x) => x.id === d.leadId)!; const v = vehicles.find((x) => x.id === d.vehicleId)!;
            return <li key={d.id} className="flex flex-wrap items-center gap-3 px-4 py-3"><span className="display tnum w-12 text-[18px] font-semibold">{d.time}</span><div className="min-w-0 flex-1"><div className="font-medium">{l.name} · {v.brand} {v.model}</div><div className="text-[13px] text-gris">{d.seller} · {l.phone}</div></div><DriveAction id={d.id} status={d.status} /></li>;
          })}
        </ul>
      </Panel>
    </div>
  );
}
