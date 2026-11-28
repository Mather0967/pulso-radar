import { useEffect, useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { api } from '@/lib/api';
import { riseIn } from '@/lib/motion';
import { useSession } from '@/lib/session';
import type { Project } from '@/lib/types';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PasswordForm } from './PasswordForm';
import { SessionsCard } from './SessionsCard';
import { initials } from './helpers';

/** Fila de ajustes: etiqueta a la izquierda, valor a la derecha, filete debajo. */
function SettingRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-center justify-between gap-4 border-b border-hairline py-3 last:border-0">
      <dt className="shrink-0 text-body text-[#8AA2B0]">{label}</dt>
      <dd className="flex min-w-0 max-w-[65%] flex-wrap justify-end gap-2 text-body text-foreground">{children}</dd>
    </div>
  );
}

/** «Mi cuenta»: perfil (solo lectura), cambio de contraseña y sesiones activas. Contenedor 1200; tarjetas hasta 760. */
export default function AccountPage() {
  const { user, isAdmin } = useSession();
  const reduced = useReducedMotion() ?? false;
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [projectsError, setProjectsError] = useState(false);
  const [sessionsVersion, setSessionsVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api<{ projects: Project[] }>('/api/projects')
      .then((res) => {
        if (!cancelled) setProjects(res.projects);
      })
      .catch(() => {
        if (!cancelled) setProjectsError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto w-full min-w-0 max-w-[1200px] space-y-8 px-4 py-6 md:px-6 md:py-8">
      <header className="space-y-2">
        <h1 className="text-display break-words">Mi cuenta</h1>
        <p className="text-body text-[#8AA2B0]">Tus datos, tu contraseña y los dispositivos donde iniciaste sesión.</p>
      </header>

      <motion.div {...riseIn(0, reduced)}>
        <Card className="max-w-[760px] p-5 md:p-6" aria-labelledby="profile-title">
          <div className="flex items-center gap-4 border-b border-hairline pb-5">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="bg-[#405c6b] text-base font-bold text-[#f7f5ef]">
                {initials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <h2 id="profile-title" className="truncate text-headline">
                {user.name}
              </h2>
              <p className="truncate font-mono text-caption text-[#8AA2B0]">{user.email}</p>
            </div>
          </div>

          <dl className="flex flex-col">
            <SettingRow label="Rol">
              <Badge variant="outline">{isAdmin ? 'Administrador' : 'Miembro'}</Badge>
            </SettingRow>
            <SettingRow label="Proyectos">
              {projects === null && !projectsError && <Skeleton className="h-6 w-48" />}
              {projectsError && <p className="text-body text-[#8AA2B0]">No pudimos cargar tus proyectos.</p>}
              {projects !== null && projects.length === 0 && (
                <p className="text-body text-[#8AA2B0]">Todavía no tenés proyectos asignados.</p>
              )}
              {projects !== null && projects.length > 0 &&
                projects.map((p) => (
                  <Badge key={p.id} variant="outline" className="max-w-full truncate">
                    {p.name}
                  </Badge>
                ))}
            </SettingRow>
          </dl>
        </Card>
      </motion.div>

      <motion.div {...riseIn(1, reduced)}>
        <Card className="max-w-[760px] p-5 md:p-6" aria-labelledby="password-title">
          <h2 id="password-title" className="mb-1 text-headline">
            Cambiar contraseña
          </h2>
          <p className="mb-5 text-body text-[#8AA2B0]">
            Usá al menos 12 caracteres. Al cambiarla se cierran tus otras sesiones.
          </p>
          <PasswordForm onChanged={() => setSessionsVersion((v) => v + 1)} />
        </Card>
      </motion.div>

      <motion.div {...riseIn(2, reduced)}>
        <Card className="max-w-[760px] p-5 md:p-6">
          <SessionsCard refreshKey={sessionsVersion} />
        </Card>
      </motion.div>
    </main>
  );
}
