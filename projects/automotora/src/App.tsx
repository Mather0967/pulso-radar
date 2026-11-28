import { ArrowLeft, Banknote, Bot, CalendarClock, CarFront, ClipboardCheck, Gauge, Inbox, LayoutGrid, Menu, Route, Search, Settings2, Users, Wrench, X } from 'lucide-react';
import { useEffect, useState, type ComponentType } from 'react';
import { CommandK } from './ui/CommandK';
import { cx } from './ui/kit';
import { VehicleSheet } from './ui/VehicleSheet';
import { useRoute, go } from './router';
import { useStore } from './store';
import { Hoy } from './pages/Hoy';
import { Stock } from './pages/Stock';
import { Consultas } from './pages/Consultas';
import { Bandeja } from './pages/Bandeja';
import { Agenda } from './pages/Agenda';
import { Tasaciones } from './pages/Tasaciones';
import { Taller } from './pages/Taller';
import { Financiacion } from './pages/Financiacion';
import { Numeros } from './pages/Numeros';
import { Automatizaciones, AutomatizacionDetalle } from './pages/Automatizaciones';
import { Recorridos } from './pages/Recorridos';
import { Ajustes } from './pages/Ajustes';

type Item = { to: string; label: string; icon: ComponentType<{ className?: string }>; badge?: number; tone?: 'signal' };
const PORTAL = import.meta.env.MODE === 'portal';

export function App() {
  const { path } = useRoute();
  const [nav, setNav] = useState(false);
  const [cmd, setCmd] = useState(false);
  const newLeads = useStore((s) => s.leads.filter((l) => l.stage === 'nuevo').length);
  const unread = useStore((s) => s.conversations.filter((c) => c.unread && !c.resolved).length);
  const pendingTrade = useStore((s) => s.appraisals.filter((a) => a.status === 'pendiente').length);
  const autos = useStore((s) => s.automations.filter((a) => a.active).length);

  useEffect(() => { setNav(false); window.scrollTo(0, 0); }, [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd((v) => !v); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);

  const groups: { title: string; items: Item[] }[] = [
    { title: 'Ventas', items: [
      { to: '/', label: 'Hoy', icon: Gauge },
      { to: '/consultas', label: 'Consultas', icon: Users, badge: newLeads, tone: 'signal' },
      { to: '/bandeja', label: 'Bandeja', icon: Inbox, badge: unread, tone: 'signal' },
      { to: '/agenda', label: 'Pruebas de manejo', icon: CalendarClock },
    ] },
    { title: 'Unidades', items: [
      { to: '/stock', label: 'Patio y stock', icon: CarFront },
      { to: '/tasaciones', label: 'Tasaciones', icon: ClipboardCheck, badge: pendingTrade },
      { to: '/taller', label: 'Taller', icon: Wrench },
    ] },
    { title: 'Gestión', items: [
      { to: '/financiacion', label: 'Financiación', icon: Banknote },
      { to: '/numeros', label: 'Números del mes', icon: LayoutGrid },
      { to: '/automatizaciones', label: 'Automatizaciones', icon: Bot, badge: autos },
    ] },
  ];
  const active = (to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(to + '/'));

  const link = (it: Item) => (
    <a key={it.to} href={'#' + it.to} aria-current={active(it.to) ? 'page' : undefined}
      className={cx('group flex h-9 items-center gap-3 rounded-[8px] px-3 text-[14.5px] transition-colors', active(it.to) ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white')}>
      <it.icon className={cx('size-[18px]', active(it.to) ? 'text-senal' : 'text-white/45 group-hover:text-white/70')} />
      <span className="flex-1">{it.label}</span>
      {!!it.badge && <span className={cx('tnum min-w-5 rounded-full px-1.5 text-center text-[12px] font-semibold leading-5', it.tone === 'signal' ? 'bg-senal text-tinta' : 'bg-white/10 text-white/70')}>{it.badge}</span>}
    </a>
  );

  return (
    <div className="flex min-h-full">
      <aside className={cx('on-dark asfalto fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col text-white transition-transform lg:translate-x-0', nav ? 'translate-x-0' : '-translate-x-full')}>
        <div className="flex items-center gap-3 px-4 pb-4 pt-5">
          <span className="grid size-9 place-items-center rounded-[9px] bg-patente"><CarFront className="size-5 text-white" /></span>
          <div className="leading-tight"><div className="display text-[18px] font-semibold">Costanera Autos</div><div className="text-[12.5px] text-white/50">Av. Italia 4410, Montevideo</div></div>
          <button className="ml-auto lg:hidden" onClick={() => setNav(false)} aria-label="Cerrar menú"><X className="size-5" /></button>
        </div>
        <button onClick={() => setCmd(true)} className="mx-3 mb-3 flex h-9 items-center gap-2 rounded-[8px] bg-white/[.06] px-3 text-[14px] text-white/50 hover:bg-white/10">
          <Search className="size-4" /><span className="flex-1 text-left">Buscar auto, cliente o patente</span><kbd className="text-[11px] text-white/40">Ctrl K</kbd>
        </button>
        <nav className="scroll-thin flex-1 space-y-4 overflow-y-auto px-2 pb-3">
          {groups.map((g) => (<div key={g.title}><div className="px-3 pb-1 text-[12.5px] text-white/40">{g.title}</div>{g.items.map(link)}</div>))}
        </nav>
        <div className="border-t border-white/10 px-2 py-2">
          {link({ to: '/recorridos', label: 'Recorridos', icon: Route })}
          {link({ to: '/ajustes', label: 'Ajustes e integraciones', icon: Settings2 })}
          <div className="mt-2 flex items-center gap-3 px-3 py-2">
            <span className="grid size-8 place-items-center rounded-full bg-senal text-[12px] font-semibold text-tinta">MO</span>
            <div className="leading-tight"><div className="text-[14px]">Martín Olivera</div><div className="text-[12.5px] text-white/50">Encargado de ventas</div></div>
          </div>
          {PORTAL && <a href="/studio/" className="flex items-center gap-2 px-3 pb-1 pt-1 text-[13px] text-white/50 hover:text-white"><ArrowLeft className="size-3.5" />RIVECT Studio</a>}
        </div>
      </aside>
      {nav && <button aria-label="Cerrar menú" className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setNav(false)} />}

      <main className="min-w-0 flex-1 lg:pl-[248px]">
        <div className="sticky top-0 z-20 flex h-12 items-center gap-3 border-b border-linea bg-hormigon/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setNav(true)} aria-label="Abrir menú"><Menu className="size-5" /></button>
          <span className="display font-semibold">Costanera Autos</span>
          <button className="ml-auto" onClick={() => setCmd(true)} aria-label="Buscar"><Search className="size-5" /></button>
        </div>
        <div className="mx-auto max-w-[1280px] px-4 py-6 md:px-8 md:py-8">
          <Page path={path} />
        </div>
      </main>
      <VehicleSheet />
      {cmd && <CommandK onClose={() => setCmd(false)} />}
    </div>
  );
}

function Page({ path }: { path: string }) {
  if (path === '/') return <Hoy />;
  if (path === '/stock') return <Stock />;
  if (path === '/consultas') return <Consultas />;
  if (path === '/bandeja') return <Bandeja />;
  if (path === '/agenda') return <Agenda />;
  if (path === '/tasaciones') return <Tasaciones />;
  if (path === '/taller') return <Taller />;
  if (path === '/financiacion') return <Financiacion />;
  if (path === '/numeros') return <Numeros />;
  if (path === '/automatizaciones') return <Automatizaciones />;
  if (path.startsWith('/automatizaciones/')) return <AutomatizacionDetalle id={path.split('/')[2]} />;
  if (path === '/recorridos') return <Recorridos />;
  if (path === '/ajustes') return <Ajustes />;
  return (
    <div className="py-20 text-center"><h1 className="text-[28px] font-semibold">Esta pantalla no existe</h1><p className="mt-2 text-gris">El enlace puede estar viejo.</p><button className="mt-4 text-patente underline" onClick={() => go('/')}>Volver a Hoy</button></div>
  );
}
