import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import type { Vehicle, VehicleStatus } from '../types';

export const usd = (n: number) => 'U$S ' + Math.round(n).toLocaleString('es-UY');
export const kmFmt = (n: number) => (n === 0 ? '0 km' : n.toLocaleString('es-UY') + ' km');
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * Blur reveal: cada palabra entra desenfocada y se asienta. Se usa una sola vez por pantalla (el saludo y la cifra de inicio),
 * como el único momento orquestado de la carga. Con movimiento reducido aparece directo.
 */
export function BlurReveal({ text, className, delay = 0, as = 'span' }: { text: string; className?: string; delay?: number; as?: 'span' | 'h1' | 'p' }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  if (reduce) return <Tag className={className}>{text}</Tag>;
  const words = text.split(' ');
  return (
    <Tag className={className} aria-label={text}>
      {words.map((w, i) => (
        <motion.span key={i} aria-hidden className="inline-block whitespace-pre"
          initial={{ opacity: 0, filter: 'blur(12px)', y: 6 }} animate={{ opacity: 1, filter: 'blur(0px)', y: 0 }}
          transition={{ duration: 0.7, delay: delay + i * 0.06, ease: [0.22, 1, 0.36, 1] }}>
          {w}{i < words.length - 1 ? ' ' : ''}
        </motion.span>
      ))}
    </Tag>
  );
}

/** Patente uruguaya (formato Mercosur): franja azul con URUGUAY, letras y números negros sobre blanco. Los 0 km llevan placa de concesionaria. */
export function Plate({ plate, size = 'md' }: { plate: string; size?: 'sm' | 'md' | 'lg' }) {
  const s = { sm: 'w-[74px] text-[12px]', md: 'w-[92px] text-[14.5px]', lg: 'w-[132px] text-[21px]' }[size];
  const band = { sm: 'text-[5px] h-[7px]', md: 'text-[6px] h-[9px]', lg: 'text-[8px] h-[12px]' }[size];
  const isNew = plate === '0 KM';
  return (
    <span className={cx('inline-flex shrink-0 flex-col overflow-hidden rounded-[4px] border border-[#9aa0a6] bg-white leading-none shadow-[0_1px_0_rgba(0,0,0,.08)]', s)} aria-label={isNew ? 'Unidad 0 km, sin patente' : `Patente ${plate}`}>
      <span className={cx('flex items-center justify-center font-semibold tracking-[0.2em] text-white', band, isNew ? 'bg-senal text-tinta' : 'bg-patente')}>{isNew ? 'CONCESIONARIA' : 'URUGUAY'}</span>
      <span className="display py-[3px] text-center font-semibold tracking-[0.06em] text-tinta tnum">{plate}</span>
    </span>
  );
}

const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (sh: number) => Math.max(0, Math.min(255, ((n >> sh) & 255) + amt));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

/** Auto visto desde arriba, pintado con el color real de la unidad. La silueta cambia con la carrocería. */
export function CarTop({ color, body = 'hatch', className }: { color: string; body?: Vehicle['body']; className?: string }) {
  const len = { hatch: 74, sedan: 82, suv: 82, pickup: 92 }[body];
  const wid = body === 'pickup' || body === 'suv' ? 40 : 36;
  const x = (100 - wid) / 2, y = (100 - len) / 2;
  const dark = shade(color, -45), glass = '#2b3844';
  const roofEnd = body === 'pickup' ? y + len * 0.52 : body === 'sedan' ? y + len * 0.72 : y + len * 0.8;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <rect x={x - 2.5} y={y + len * 0.16} width="3" height="11" rx="1.5" fill="#1d2126" />
      <rect x={x + wid - 0.5} y={y + len * 0.16} width="3" height="11" rx="1.5" fill="#1d2126" />
      <rect x={x - 2.5} y={y + len * 0.7} width="3" height="11" rx="1.5" fill="#1d2126" />
      <rect x={x + wid - 0.5} y={y + len * 0.7} width="3" height="11" rx="1.5" fill="#1d2126" />
      <rect x={x} y={y} width={wid} height={len} rx={wid * 0.32} fill={color} stroke={dark} strokeWidth="1.2" />
      <path d={`M${x + 4} ${y + len * 0.27} Q50 ${y + len * 0.21} ${x + wid - 4} ${y + len * 0.27} L${x + wid - 6} ${y + len * 0.38} L${x + 6} ${y + len * 0.38}Z`} fill={glass} />
      <rect x={x + 6} y={y + len * 0.4} width={wid - 12} height={roofEnd - (y + len * 0.4)} rx="3" fill={shade(color, -18)} />
      {body === 'pickup'
        ? <rect x={x + 4} y={roofEnd + 3} width={wid - 8} height={y + len - roofEnd - 7} rx="2" fill={shade(color, -60)} />
        : <path d={`M${x + 6} ${roofEnd} L${x + wid - 6} ${roofEnd} L${x + wid - 4.5} ${roofEnd + 6} Q50 ${roofEnd + 9} ${x + 4.5} ${roofEnd + 6}Z`} fill={glass} />}
      <rect x={x + 4} y={y + 1.5} width="7" height="3" rx="1.5" fill="#fff6d6" />
      <rect x={x + wid - 11} y={y + 1.5} width="7" height="3" rx="1.5" fill="#fff6d6" />
      <rect x={x + 4} y={y + len - 4.2} width="7" height="2.6" rx="1.2" fill="#c0392b" />
      <rect x={x + wid - 11} y={y + len - 4.2} width="7" height="2.6" rx="1.2" fill="#c0392b" />
    </svg>
  );
}

export const STATUS_STYLE: Record<VehicleStatus, { dot: string; chip: string; ring: string }> = {
  disponible: { dot: 'bg-ok', chip: 'bg-ok-claro text-ok', ring: 'ring-ok/0' },
  reservado: { dot: 'bg-patente', chip: 'bg-patente-claro text-patente', ring: 'ring-patente' },
  prueba: { dot: 'bg-senal', chip: 'bg-senal-claro text-[#8a5a00]', ring: 'ring-senal' },
  preparacion: { dot: 'bg-gris', chip: 'bg-hormigon-2 text-gris', ring: 'ring-gris' },
  entrega: { dot: 'bg-tinta', chip: 'bg-tinta text-white', ring: 'ring-tinta' },
};

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[12.5px] font-medium', className)}>{children}</span>;
}

type BtnProps = { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'quiet' | 'line' | 'signal' | 'dark'; className?: string; type?: 'button' | 'submit'; disabled?: boolean; title?: string };
export function Button({ children, onClick, variant = 'line', className, type = 'button', disabled, title }: BtnProps) {
  const v = {
    primary: 'bg-patente text-white hover:bg-patente-2',
    signal: 'bg-senal text-tinta hover:brightness-95',
    line: 'border border-linea bg-chapa text-tinta hover:border-gris-2',
    quiet: 'text-patente hover:bg-patente-claro',
    dark: 'bg-white/10 text-white hover:bg-white/15',
  }[variant];
  return <button type={type} title={title} disabled={disabled} onClick={onClick} className={cx('inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-[8px] px-3.5 text-[14px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50', v, className)}>{children}</button>;
}

export function Panel({ title, sub, action, children, className, bodyClass }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cx('rounded-chapa border border-linea bg-chapa', className)}>
      {title && (
        <header className="flex items-start justify-between gap-3 border-b border-linea px-4 py-3">
          <div><h2 className="text-[17px] font-semibold leading-tight">{title}</h2>{sub && <p className="mt-0.5 text-[13px] text-gris">{sub}</p>}</div>
          {action}
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-[30px] font-semibold leading-none">{title}</h1>{sub && <p className="mt-1.5 max-w-[62ch] text-gris">{sub}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Initials({ name, className }: { name: string; className?: string }) {
  const i = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return <span className={cx('grid size-8 shrink-0 place-items-center rounded-full bg-hormigon-2 text-[12px] font-semibold text-gris', className)}>{i}</span>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block"><span className="mb-1 block text-[13px] font-medium text-gris">{label}</span>{children}{hint && <span className="mt-1 block text-[12px] text-gris-2">{hint}</span>}</label>;
}
export const inputCls = 'h-9 w-full rounded-[8px] border border-linea bg-chapa px-3 text-[14.5px] outline-none focus:border-patente';
