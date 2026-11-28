/**
 * Administración del portal (/administracion). Solo administradores: si la sesión no es admin
 * no se renderiza nada (el router ya redirige a Inicio).
 *
 * Pestaña activa en la query `?tab=users|grants|messages` (por defecto users).
 *
 * data-testid:
 *  - tab-users, tab-grants, tab-messages: pestañas (Radix Tabs, role=tab).
 *  - messages-badge: no leídos en la pestaña Mensajes (solo si hay).
 *  - admin-stats: resumen (Activos, Administradores, Inactivos, Sin leer).
 *  Usuarios (UsersTab):
 *  - users-table, user-row (data-user-id), user-search, user-count, user-role, user-toggle,
 *    user-grants (abre Permisos), invite-open (abre InviteDialog).
 *  - deactivate-dialog, deactivate-confirm.
 *  Invitación (InviteDialog):
 *  - invite-dialog, invite-form, invite-email, invite-role, invite-pulso, invite-landur,
 *    invite-submit, invite-result, invite-url, invite-copy, invite-expiry.
 *  Permisos (GrantsTab):
 *  - grants-tab, grants-form, grant-user, grant-pulso, grant-landur, grants-note,
 *    grants-save, grants-confirm, grants-confirm-save.
 *  Mensajes (MessagesTab):
 *  - messages-tab, message-compose, message-to, message-body, message-send, unread-count,
 *    mark-all-read, messages-list, message-item (data-message-id, data-read), mark-read.
 */
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useSearchParams } from 'react-router-dom';
import { CountUp } from '@/components/motion/CountUp';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { riseIn } from '@/lib/motion';
import { useSession } from '@/lib/session';
import { GrantsTab } from './GrantsTab';
import { MessagesTab } from './MessagesTab';
import { statsFromUsers, unreadBadgeText } from './helpers';
import { UsersTab } from './UsersTab';
import { useMessages } from './useMessages';
import { useUsers } from './useUsers';

type TabName = 'users' | 'grants' | 'messages';
const TABS: TabName[] = ['users', 'grants', 'messages'];

function parseTab(value: string | null): TabName {
  return TABS.includes(value as TabName) ? (value as TabName) : 'users';
}

export default function AdminPage() {
  const { isAdmin } = useSession();
  if (!isAdmin) return null;
  return <AdminPanel />;
}

function AdminPanel() {
  const { user } = useSession();
  const [params, setParams] = useSearchParams();
  const tab = parseTab(params.get('tab'));
  const [grantUserId, setGrantUserId] = useState<string | null>(null);

  const usersState = useUsers();
  const messagesState = useMessages(true);

  function setTab(next: TabName) {
    setParams(
      (prev) => {
        const copy = new URLSearchParams(prev);
        copy.set('tab', next);
        return copy;
      },
      { replace: true },
    );
  }

  function openGrants(id: string) {
    setGrantUserId(id);
    setTab('grants');
  }

  const loaded = usersState.status === 'ready';
  const stats = statsFromUsers(usersState.users);
  const usersValue = (n: number) => (loaded ? n : null);
  const unreadValue = messagesState.status === 'ready' ? messagesState.unread : null;

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-10">
      <header className="flex flex-col gap-4">
        <p className="eyebrow">Solo administradores</p>
        <h1 className="text-display text-foreground">Administración del portal</h1>
        <p className="max-w-2xl text-body text-[#8AA2B0]">
          Usuarios, invitaciones, permisos y mensajes del equipo. Cambiar rol, estado o permisos cierra las sesiones del
          usuario.
        </p>
        <dl data-testid="admin-stats" className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat index={0} label="Activos" value={usersValue(stats.active)} />
          <Stat index={1} label="Administradores" value={usersValue(stats.admins)} />
          <Stat index={2} label="Inactivos" value={usersValue(stats.inactive)} />
          <Stat index={3} label="Sin leer" value={unreadValue} accent />
        </dl>
      </header>

      <Tabs value={tab} onValueChange={(v) => setTab(v as TabName)} className="flex flex-col gap-6">
        <TabsList
          aria-label="Secciones de administración"
          indicatorId="admin-tabs"
          className="max-w-full self-start justify-start overflow-x-auto"
        >
          <TabsTrigger value="users" data-testid="tab-users">
            Usuarios
            {loaded ? <span className="ml-2 text-caption tabular-nums text-[#8AA2B0]">{usersState.users.length}</span> : null}
          </TabsTrigger>
          <TabsTrigger value="grants" data-testid="tab-grants">
            Permisos
          </TabsTrigger>
          <TabsTrigger value="messages" data-testid="tab-messages">
            Mensajes
            {messagesState.unread > 0 ? (
              <span data-testid="messages-badge" className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-caption font-medium tabular-nums text-[#FF9A63]">
                {unreadBadgeText(messagesState.unread)}
              </span>
            ) : null}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <UsersTab
            users={usersState.users}
            status={usersState.status}
            error={usersState.error}
            onRetry={usersState.reload}
            selfId={user?.id}
            onUpdateUser={usersState.updateUser}
            onOpenGrants={openGrants}
          />
        </TabsContent>

        <TabsContent value="grants">
          <GrantsTab
            users={usersState.users}
            status={usersState.status}
            error={usersState.error}
            onRetry={usersState.reload}
            selectedId={grantUserId}
            onSelect={setGrantUserId}
            onUpdateGrants={usersState.updateGrants}
          />
        </TabsContent>

        <TabsContent value="messages">
          <MessagesTab
            messages={messagesState.messages}
            admins={messagesState.admins}
            unread={messagesState.unread}
            status={messagesState.status}
            error={messagesState.error}
            onRetry={() => void messagesState.reload()}
            onSend={messagesState.send}
            onMarkRead={messagesState.markRead}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** Feature metric: `value` null = todavía no hay dato (se muestra «–» y CountUp no se monta). */
function Stat({ index, label, value, accent = false }: { index: number; label: string; value: number | null; accent?: boolean }) {
  const reduced = useReducedMotion() ?? false;
  const lit = accent && value !== null && value > 0;
  return (
    <motion.div {...riseIn(index, reduced)} className="surface flex flex-col gap-2 p-5">
      <dt className="text-caption uppercase tracking-[0.06em] text-[#8AA2B0]">{label}</dt>
      <dd className={`text-[40px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${lit ? 'text-primary' : 'text-foreground'}`}>
        {value === null ? '–' : <CountUp value={value} />}
      </dd>
    </motion.div>
  );
}
