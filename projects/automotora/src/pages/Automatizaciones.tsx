import { ArrowLeft, CarFront, CheckCircle2, Clock3, Filter, MessageSquare, Play, Tag, Wrench, Zap } from 'lucide-react';
import { go } from '../router';
import { runAutomation, toggleAutomation, useStore } from '../store';
import type { Automation } from '../types';
import { Button, PageHead, Panel, cx } from '../ui/kit';

const ICON = { zap: Zap, clock: Clock3, car: CarFront, message: MessageSquare, tag: Tag, wrench: Wrench };

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors', on ? 'bg-patente' : 'bg-linea')}>
      <span className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform', on ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  );
}

export function Automatizaciones() {
  const list = useStore((s) => s.automations);
  return (
    <div>
      <PageHead title="Automatizaciones" sub="Tareas que el sistema hace solo. Cada una se puede apagar, ejecutar a mano y revisar qué hizo." />
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((a) => {
          const I = ICON[a.icon];
          return (
            <div key={a.id} role="link" tabIndex={0} onClick={() => go('/automatizaciones/' + a.id)} onKeyDown={(e) => e.key === 'Enter' && go('/automatizaciones/' + a.id)}
              className="cursor-pointer rounded-chapa border border-linea bg-chapa p-4 hover:border-gris-2">
              <div className="flex items-start gap-3">
                <span className={cx('grid size-10 shrink-0 place-items-center rounded-[9px]', a.active ? 'bg-patente text-white' : 'bg-hormigon text-gris')}><I className="size-5" /></span>
                <div className="min-w-0 flex-1"><h2 className="text-[18px] font-semibold leading-tight">{a.name}</h2><p className="mt-1 text-[14px] text-gris">{a.summary}</p></div>
                <Toggle on={a.active} onClick={() => toggleAutomation(a.id)} label={`${a.active ? 'Apagar' : 'Encender'} ${a.name}`} />
              </div>
              <div className="mt-3 border-t border-linea pt-2 text-[13px] text-gris-2">{a.history[0] ? `Última vez: ${a.history[0].at}, ${a.history[0].text.toLowerCase()}` : 'Todavía no se ejecutó'}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AutomatizacionDetalle({ id }: { id: string }) {
  const a = useStore((s) => s.automations.find((x) => x.id === id));
  if (!a) return <p className="text-gris">Esta automatización no existe. <button className="text-patente underline" onClick={() => go('/automatizaciones')}>Ver todas</button></p>;
  const I = ICON[a.icon];
  return (
    <div>
      <button onClick={() => go('/automatizaciones')} className="mb-3 flex items-center gap-1.5 text-[14px] text-gris hover:text-tinta"><ArrowLeft className="size-4" />Automatizaciones</button>
      <div className="mb-5 flex flex-wrap items-start gap-4">
        <span className="grid size-12 place-items-center rounded-[10px] bg-patente text-white"><I className="size-6" /></span>
        <div className="min-w-0 flex-1"><h1 className="text-[30px] font-semibold leading-none">{a.name}</h1><p className="mt-1.5 max-w-[64ch] text-gris">{a.summary}</p></div>
        <div className="flex items-center gap-3"><span className="text-[14px] text-gris">{a.active ? 'Activa' : 'Apagada'}</span><Toggle on={a.active} onClick={() => toggleAutomation(a.id)} label="Activar" /><Button variant="primary" onClick={() => runAutomation(a.id)}><Play className="size-4" />Ejecutar ahora</Button></div>
      </div>
      <Flow a={a} />
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Panel title="Mensaje que genera" sub="Con datos de un cliente de ejemplo" bodyClass="space-y-3 p-4">
          <div className="rounded-[10px] bg-[#e9e4dc] p-4"><div className="ml-auto max-w-[88%] rounded-[12px] rounded-br-[4px] bg-[#d9f7c9] px-3 py-2 text-[14.5px]">{a.sample}<div className="mt-1 text-right text-[11.5px] text-gris">en cola</div></div></div>
          <p className="rounded-[8px] bg-hormigon px-3 py-2 text-[13.5px] text-gris">Plantilla: {a.template}</p>
        </Panel>
        <div className="space-y-4">
          <Panel title="Historial" bodyClass="">
            {a.history.length === 0 ? <p className="p-4 text-[14px] text-gris">Todavía no se ejecutó. Probala con Ejecutar ahora.</p> : (
              <ul className="divide-y divide-linea">{a.history.slice(0, 8).map((h, i) => <li key={i} className="flex gap-3 px-4 py-2.5 text-[14.5px]"><span className="w-[84px] shrink-0 text-gris">{h.at}</span>{h.text}</li>)}</ul>
            )}
          </Panel>
          <Panel title="Impacto" sub="Escenario ilustrativo con datos de ejemplo" bodyClass="grid grid-cols-2 gap-px bg-linea">
            {a.impact.map((m) => <div key={m.label} className="bg-chapa p-4"><div className="display tnum text-[26px] font-semibold leading-none">{m.value}</div><div className="mt-1 text-[13px] text-gris">{m.label}</div></div>)}
          </Panel>
        </div>
      </div>
    </div>
  );
}

/** Diagrama de la regla: es una secuencia real (cuándo, si se cumple, entonces, resultado), por eso va en orden con conectores. */
function Flow({ a }: { a: Automation }) {
  const node = (kind: string, Icon: typeof Zap, text: string, key?: string) => (
    <div key={key} className="w-[220px] shrink-0 rounded-[10px] border border-linea bg-chapa">
      <div className="flex items-center gap-1.5 border-b border-linea px-3 py-1.5 text-[12.5px] text-gris"><Icon className="size-3.5" />{kind}</div>
      <div className="px-3 py-2.5 text-[14.5px] font-medium leading-snug">{text}</div>
    </div>
  );
  const line = <span className="h-0.5 w-8 shrink-0 bg-gris-2/60" aria-hidden />;
  return (
    <Panel bodyClass="scroll-thin overflow-x-auto p-6 showroom-floor rounded-chapa">
      <div className="flex min-w-max items-center">
        {node('Cuando', Zap, a.trigger)}{line}
        {node('Si se cumple', Filter, a.condition)}{line}
        <div className="flex flex-col gap-3 border-l-2 border-gris-2/60 pl-0">{a.actions.map((x, i) => <div key={i} className="flex items-center"><span className="h-0.5 w-6 bg-gris-2/60" />{node('Entonces', Play, x)}</div>)}</div>
        {line}{node('Resultado', CheckCircle2, a.result)}
      </div>
    </Panel>
  );
}
