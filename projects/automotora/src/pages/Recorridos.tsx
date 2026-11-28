import { Check, RotateCcw } from 'lucide-react';
import { go } from '../router';
import { reset, useStore } from '../store';
import { Button, PageHead, cx } from '../ui/kit';

type Step = { key: string; title: string; detail: string; action?: { label: string; to: string } };
const TOURS: { title: string; sub: string; steps: Step[] }[] = [
  {
    title: 'De la consulta a la prueba de manejo', sub: 'Una persona escribe por Instagram un domingo a la noche y el lunes está manejando el auto.',
    steps: [
      { key: 'simulo', title: 'Simulá una consulta entrante', detail: 'Llega por Instagram. En dos segundos recibe precio, kilómetros y horarios sin que nadie la toque.', action: { label: 'Abrir bandeja', to: '/bandeja' } },
      { key: 'respondio', title: 'Respondé vos', detail: 'Usá una respuesta rápida o escribí. La consulta pasa sola a Contactado.', action: { label: 'Abrir bandeja', to: '/bandeja' } },
      { key: 'agendo', title: 'Agendá la prueba de manejo', detail: 'Desde la ficha de la consulta: elegí la hora y queda en la agenda del vendedor.', action: { label: 'Abrir consultas', to: '/consultas' } },
      { key: 'en-ruta', title: 'Marcá que salió a manejar', detail: 'En el patio el lugar queda vacío y marcado: el auto está en la calle.', action: { label: 'Abrir pruebas', to: '/agenda' } },
    ],
  },
  {
    title: 'Un usado en parte de pago', sub: 'Gonzalo quiere el Corolla Cross y entregar su Onix 2019.',
    steps: [
      { key: 'taso', title: 'Hacé la oferta por el Onix', detail: 'La oferta descuenta margen, preparación y kilómetros de más. Ajustala y enviala.', action: { label: 'Abrir tasaciones', to: '/tasaciones?t=t3' } },
      { key: 'financio', title: 'Simulá la cuota del resto', detail: 'Elegí entrega y plazo frente al cliente y mandá la solicitud de crédito.', action: { label: 'Abrir financiación', to: '/financiacion?l=l06' } },
      { key: 'cerro', title: 'Cerrá la venta', detail: 'Pasá la consulta a Vendido: el auto se mueve a la zona de entregas del patio.', action: { label: 'Abrir consultas', to: '/consultas?l=l06' } },
    ],
  },
  {
    title: 'Del taller al patio', sub: 'Un usado que entró como toma queda listo, se publica y se mueve.',
    steps: [
      { key: 'publico', title: 'Marcá listo el Toyota Yaris', detail: 'Está en el Box 1. Al terminar la preparación pasa a un lugar libre del patio y se publica.', action: { label: 'Abrir taller', to: '/taller' } },
      { key: 'vio-yaris', title: 'Encontralo en el patio', detail: 'Abrí su ficha: precio, margen y quién preguntó.', action: { label: 'Abrir patio', to: '/stock' } },
      { key: 'bajo-precio', title: 'Mové una unidad quieta', detail: 'Las que tienen más de 60 días llevan un precio sugerido que cuida el margen. Aplicá uno.', action: { label: 'Ver unidades quietas', to: '/stock?f=quietos' } },
      { key: 'ejecuto-a_estancado', title: 'Avisá a quienes la consultaron', detail: 'La automatización de unidades quietas avisa del nuevo precio a las consultas anteriores.', action: { label: 'Abrir automatización', to: '/automatizaciones/a_estancado' } },
    ],
  },
];

export function Recorridos() {
  const done = useStore((s) => s.done);
  return (
    <div className="max-w-[900px]">
      <PageHead title="Recorridos" sub="Tres circuitos para mostrar el sistema de punta a punta. Cada paso se marca solo cuando ocurre."
        actions={<Button variant="quiet" onClick={() => { if (confirm('Se borran los cambios de esta demo y vuelve el escenario inicial. ¿Seguimos?')) reset(); }}><RotateCcw className="size-4" />Restaurar escenario inicial</Button>} />
      <div className="space-y-5">
        {TOURS.map((t) => {
          const n = t.steps.filter((s) => done[s.key]).length;
          const nextIdx = t.steps.findIndex((s) => !done[s.key]);
          return (
            <section key={t.title} className="overflow-hidden rounded-chapa border border-linea bg-chapa">
              <header className="px-5 pb-3 pt-4">
                <div className="flex items-baseline justify-between gap-3"><h2 className="text-[22px] font-semibold">{t.title}</h2><span className="tnum shrink-0 text-[14px] text-gris">{n} de {t.steps.length}</span></div>
                <p className="text-gris">{t.sub}</p>
                <div className="mt-3 h-1.5 rounded-full bg-hormigon"><div className="h-full rounded-full bg-ok transition-[width] duration-500" style={{ width: `${(n / t.steps.length) * 100}%` }} /></div>
              </header>
              <ol className="divide-y divide-linea border-t border-linea">
                {t.steps.map((s, i) => {
                  const ok = !!done[s.key]; const next = i === nextIdx;
                  return (
                    <li key={s.key} className={cx('flex flex-wrap items-center gap-4 px-5 py-3.5', next && 'bg-senal-claro/60')}>
                      <span className={cx('grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold', ok ? 'bg-ok text-white' : next ? 'bg-senal text-tinta' : 'bg-hormigon text-gris')}>{ok ? <Check className="size-4" /> : i + 1}</span>
                      <div className="min-w-0 flex-1"><div className={cx('font-medium', ok && 'text-gris line-through decoration-gris-2')}>{s.title}</div><div className="text-[14px] text-gris">{s.detail}</div></div>
                      {s.action && !ok && <Button variant={next ? 'primary' : 'line'} onClick={() => go(s.action!.to)}>{s.action.label}</Button>}
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}
