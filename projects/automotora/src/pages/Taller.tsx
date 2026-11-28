import { useStore, setService } from '../store';
import type { ServiceJob } from '../types';
import { Button, Chip, PageHead, Panel, Plate, cx } from '../ui/kit';

const BAYS: ServiceJob['bay'][] = ['Box 1', 'Box 2', 'Box 3', 'Lavadero'];
const NEXT: Record<ServiceJob['status'], { to: ServiceJob['status']; label: string } | null> = {
  agendado: { to: 'en box', label: 'Entró al box' }, 'en box': { to: 'listo', label: 'Marcar listo' }, listo: { to: 'entregado', label: 'Entregado' }, entregado: null,
};
const TONE: Record<ServiceJob['status'], string> = { agendado: 'bg-hormigon text-gris', 'en box': 'bg-senal-claro text-[#8a5a00]', listo: 'bg-ok-claro text-ok', entregado: 'bg-hormigon text-gris-2' };

export function Taller() {
  const jobs = useStore((s) => s.service);
  return (
    <div>
      <PageHead title="Taller" sub="Service de clientes y preparación de las unidades que entran al stock. Cuando un auto propio queda listo, pasa solo al patio y se publica." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {BAYS.map((bay) => {
          const here = jobs.filter((j) => j.bay === bay && j.status !== 'entregado').sort((a, b) => a.time.localeCompare(b.time));
          return (
            <Panel key={bay} title={bay} sub={here.some((j) => j.status === 'en box') ? 'Ocupado' : 'Libre'} bodyClass="space-y-2 p-3">
              {here.length === 0 && <p className="py-6 text-center text-[14px] text-gris-2">Sin trabajos</p>}
              {here.map((j) => {
                const nx = NEXT[j.status];
                return (
                  <div key={j.id} className={cx('rounded-[8px] border p-3', j.status === 'en box' ? 'border-senal' : 'border-linea')}>
                    <div className="flex items-center justify-between gap-2"><Plate plate={j.plate} size="sm" /><span className="tnum text-[13px] text-gris">{j.time}</span></div>
                    <div className="mt-2 font-medium leading-tight">{j.vehicle}</div>
                    <div className="text-[13px] text-gris">{j.kind} · {j.client}</div>
                    <div className="mt-2 flex items-center justify-between gap-2"><Chip className={TONE[j.status]}>{j.status}</Chip>{nx && <Button onClick={() => setService(j.id, nx.to)} variant={nx.to === 'listo' ? 'primary' : 'line'} className="h-8 px-2.5 text-[13px]">{nx.label}</Button>}</div>
                  </div>
                );
              })}
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
