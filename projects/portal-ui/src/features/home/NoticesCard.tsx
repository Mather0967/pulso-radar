import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/lib/session';
import { dateChip, dateText, timeText, toProjectKey, PROJECT_LABEL, useDelayed } from './shared';
import { useNotices } from './useNotices';

const MAX_ROWS = 5;

export function NoticesCard() {
  const { isAdmin } = useSession();
  const { data, error, loading, refresh } = useNotices();
  const showSkeleton = useDelayed(loading && !data && !error);

  const upcoming = data?.upcoming ?? [];
  const unread = isAdmin ? (data?.unreadMessages ?? 0) : 0;
  const visible = upcoming.slice(0, MAX_ROWS);

  return (
    <section data-testid="notices-card" aria-labelledby="notices-title" className="surface p-5 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="notices-title" className="text-headline">Centro de avisos</h2>
          <p className="text-body text-[#8AA2B0]">Trabajos de los próximos 7 días y mensajes del equipo.</p>
        </div>
        <Button asChild variant="outline" size="sm" className="min-h-11 rounded-full md:min-h-0">
          <Link to="/calendario">Ver calendario</Link>
        </Button>
      </header>

      <div className="mt-4">
        {error && (
          <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-control border border-destructive/50 bg-destructive/10 p-3 text-sm">
            <span>No se pudieron cargar los avisos.</span>
            <Button variant="outline" size="sm" className="min-h-11 md:min-h-0" onClick={refresh}>Reintentar</Button>
          </div>
        )}

        {!data && !error && showSkeleton && (
          <div className="flex flex-col gap-2" aria-busy="true" aria-label="Cargando avisos">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded-control" />
            ))}
          </div>
        )}

        {data && (
          <>
            {visible.length === 0 && unread === 0 && (
              <p className="py-3 text-body text-[#8AA2B0]">No hay nada que vencer esta semana.</p>
            )}

            {visible.length > 0 && (
              <ul className="flex flex-col">
                {visible.map((job) => {
                  const chip = dateChip(job.date);
                  const time = timeText(job);
                  return (
                    <li key={job.id} data-testid="notice-item" className="flex min-w-0 items-center gap-3 border-b border-hairline py-3 last:border-0">
                      <div className="flex h-12 w-14 shrink-0 flex-col items-center justify-center rounded-control border border-hairline bg-surface-2 font-mono tabular-nums">
                        <span className="text-caption uppercase leading-4 text-[#8AA2B0]">{chip.top}</span>
                        <span className="text-sm font-semibold leading-5">{chip.bottom}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-body font-medium">{job.title}</p>
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-caption tabular-nums text-[#8AA2B0]">
                          <span>{dateText(job.date)}{time ? ` · ${time}` : ''}</span>
                        </p>
                        <Badge variant={toProjectKey(job.project)} className="mt-1 max-w-full">
                          {PROJECT_LABEL[toProjectKey(job.project)]}
                        </Badge>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {upcoming.length > MAX_ROWS && (
              <p className="pt-2 text-caption">
                <Link to="/calendario" className="inline-flex min-h-11 items-center text-[#8AA2B0] underline-offset-4 md:min-h-0 hover:text-foreground hover:underline rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  Ver los {upcoming.length - MAX_ROWS} restantes en el calendario
                </Link>
              </p>
            )}

            {unread > 0 && (
              <Link
                to="/administracion?tab=messages"
                data-testid="unread-badge"
                className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-control border border-hairline px-3 py-2.5 text-body transition-colors duration-150 hover:border-hairline-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>{unread === 1 ? 'Tenés 1 mensaje sin leer.' : `Tenés ${unread} mensajes sin leer.`}</span>
                <span className="text-[#8AA2B0]">Ver mensajes</span>
              </Link>
            )}
          </>
        )}
      </div>
    </section>
  );
}
