import type { Finance, ScenarioRow } from './finance'
import { num, money } from './finance'

// Colores de la vista vieja (data viz). Solo para series; la mandarina queda reservada para la acción primaria.
const COLORS = ['#6eafc9', '#fa843f', '#9fb96c']

/** Tiempo manual antes y después, por escenario (barras). */
function HoursBars({ scenarios }: { scenarios: ScenarioRow[] }) {
  const max = Math.max(1, ...scenarios.map((s) => s.hoursBefore ?? 0))
  return (
    <div className="surface rounded-control p-4">
      <h4 className="text-body font-semibold text-foreground">Tiempo manual por mes</h4>
      <p className="mb-3 text-caption text-[#8AA2B0]">Actual → automatizado; proyección editable.</p>
      <div className="space-y-3">
        {scenarios.map((s, i) => (
          <div key={s.id} className="grid grid-cols-[6rem_1fr] items-center gap-3 text-caption">
            <span className="text-foreground">{s.label}</span>
            <div>
              <div className="h-2 rounded-full bg-surface-2">
                <div className="h-2 rounded-full bg-[#8AA2B0]" style={{ width: `${((s.hoursBefore ?? 0) / max) * 100}%` }} />
              </div>
              <div className="mt-1 h-2 rounded-full bg-surface-2">
                <div
                  className="h-2 rounded-full"
                  style={{ width: `${((s.hoursAfter ?? 0) / max) * 100}%`, background: COLORS[i] }}
                />
              </div>
              <b className="mt-1 block font-normal tabular-nums text-[#8AA2B0]">
                {num(s.hoursBefore)} → {num(s.hoursAfter)} h
              </b>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Cambio operativo mensual con barras a los dos lados de cero: los negativos se muestran en rojo. */
function CashBars({ scenarios }: { scenarios: ScenarioRow[] }) {
  const max = Math.max(1, ...scenarios.map((s) => Math.abs(s.monthlyDelta ?? 0)))
  return (
    <div className="surface rounded-control p-4">
      <h4 className="text-body font-semibold text-foreground">Cambio operativo mensual</h4>
      <p className="mb-3 text-caption text-[#8AA2B0]">Ahorro efectivo + contribución adicional − costo mensual.</p>
      <div className="space-y-3">
        {scenarios.map((s, i) => {
          const delta = s.monthlyDelta ?? 0
          const negative = delta < 0
          const width = (Math.abs(delta) / max) * 50
          return (
            <div key={s.id} className="grid grid-cols-[6rem_1fr] items-center gap-3 text-caption">
              <span className="text-foreground">{s.label}</span>
              <div className="relative h-3 rounded-full bg-surface-2">
                <i className="absolute inset-y-0 left-1/2 w-px bg-hairline-strong" />
                <div
                  className="absolute inset-y-0 rounded-full"
                  style={{
                    left: negative ? `${50 - width}%` : '50%',
                    width: `${width}%`,
                    background: negative ? '#cf7878' : COLORS[i],
                  }}
                />
              </div>
              <b className="col-start-2 font-normal tabular-nums text-[#8AA2B0]">{money(s.monthlyDelta)}</b>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Impacto acumulado a doce meses, descontado el pago inicial. Sin curva si faltan datos. */
function CumulativeCurve({ scenarios }: { scenarios: ScenarioRow[] }) {
  const values = scenarios.flatMap((s) => s.cumulative.map((p) => p.value)).filter((v): v is number => v !== null)
  if (!values.length) {
    return <p className="text-caption text-[#8AA2B0]">Completá costos y conversión para calcular la proyección.</p>
  }
  const low = Math.min(0, ...values)
  const high = Math.max(1, ...values)
  const y = (v: number) => 130 - ((v - low) / (high - low)) * 105
  const x = (month: number) => 45 + month * 32
  const label = 'Cambio operativo acumulado en doce meses, luego de descontar la implementación'

  return (
    <svg viewBox="0 0 455 160" role="img" aria-label={label} className="h-auto w-full text-[#8AA2B0]">
      <line x1="45" x2="429" y1={y(0)} y2={y(0)} stroke="currentColor" opacity=".3" />
      <text x="2" y="17" fill="currentColor" fontSize="10">
        {money(high)}
      </text>
      <text x="2" y="145" fill="currentColor" fontSize="10">
        {money(low)}
      </text>
      {scenarios.map((s, i) =>
        s.cumulative.every((p) => p.value !== null) ? (
          <polyline
            key={s.id}
            fill="none"
            stroke={COLORS[i]}
            strokeWidth="2.5"
            points={s.cumulative.map((p) => `${x(p.month)},${y(p.value as number)}`).join(' ')}
          />
        ) : null,
      )}
      <text x="45" y="157" fill="currentColor" fontSize="10">
        Mes 0
      </text>
      <text x="394" y="157" fill="currentColor" fontSize="10">
        Mes 12
      </text>
    </svg>
  )
}

export function ScenarioCharts({ finance }: { finance: Finance }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <HoursBars scenarios={finance.scenarios} />
      <CashBars scenarios={finance.scenarios} />
      <div className="surface rounded-control p-4 md:col-span-2">
        <h4 className="text-body font-semibold text-foreground">Impacto acumulado en 12 meses</h4>
        <p className="mb-3 text-caption text-[#8AA2B0]">
          Descuenta el pago inicial; no incluye el valor de capacidad como ganancia.
        </p>
        <CumulativeCurve scenarios={finance.scenarios} />
        <ul className="mt-2 flex flex-wrap gap-3 text-caption text-foreground">
          {finance.scenarios.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <span className="inline-block size-2.5 rounded-full" style={{ background: COLORS[i] }} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
