import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePulso } from '@/data/store'
import { LIMITS } from '@/data/workspace'
import type { Task } from '@/data/types'
import { useAccess } from '@/lib/access'

const byDue = (a: Task, b: Task) => (a.due || '9999').localeCompare(b.due || '9999')

/** Tareas globales (#task-form de operations.mjs): pendientes y completadas. */
export function TasksPanel() {
  const { state, dispatch } = usePulso()
  const { canEdit } = useAccess()
  const [title, setTitle] = useState('')
  const tasks = state.portfolio.tasks
  const today = new Date().toISOString().slice(0, 10)
  const pending = tasks.filter((t) => t.status === 'pending').sort(byDue)
  const done = tasks.filter((t) => t.status === 'done').sort(byDue)

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!canEdit) return
    const form = e.currentTarget
    const data = new FormData(form)
    const trimmed = String(data.get('title') ?? '').trim()
    if (!trimmed) return
    if (tasks.length >= LIMITS.tasks) return toast.error('Límite de tareas alcanzado.')
    dispatch({
      type: 'task/add',
      task: {
        id: crypto.randomUUID(),
        title: trimmed,
        due: String(data.get('due') ?? ''),
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    })
    form.reset()
    setTitle('')
  }

  return (
    <div className="flex flex-col gap-6">
      {canEdit ? (
        <form id="task-form" className="flex flex-col gap-3 sm:flex-row" onSubmit={onSubmit}>
          <Input
            name="title"
            aria-label="Nueva tarea"
            maxLength={300}
            required
            placeholder="¿Qué hay que hacer?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1"
          />
          <Input name="due" type="date" aria-label="Vencimiento" className="sm:w-48" />
          <Button type="submit">Agregar</Button>
        </form>
      ) : (
        <p className="text-caption text-ink-2">Modo solo lectura: no se pueden agregar ni completar tareas.</p>
      )}

      <section aria-label="Tareas pendientes" className="flex flex-col gap-3">
        <h3 className="text-headline text-ink">Pendientes · {pending.length}</h3>
        <ul className="task-list flex flex-col gap-2">
          {pending.map((task) => (
            <TaskItem key={task.id} task={task} today={today} canEdit={canEdit} onToggle={() => dispatch({ type: 'task/toggle', id: task.id })} onDelete={() => dispatch({ type: 'task/remove', id: task.id })} />
          ))}
          {pending.length === 0 && <li className="empty-state text-body text-ink-2">Una buena próxima acción hace avanzar el expediente. Agregá la primera.</li>}
        </ul>
      </section>

      {done.length > 0 && (
        <section aria-label="Tareas completadas" className="flex flex-col gap-3">
          <h3 className="text-headline text-ink-2">Completadas · {done.length}</h3>
          <ul className="task-list flex flex-col gap-2">
            {done.map((task) => (
              <TaskItem key={task.id} task={task} today={today} canEdit={canEdit} onToggle={() => dispatch({ type: 'task/toggle', id: task.id })} onDelete={() => dispatch({ type: 'task/remove', id: task.id })} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function TaskItem({
  task,
  today,
  canEdit,
  onToggle,
  onDelete,
}: {
  task: Task
  today: string
  canEdit: boolean
  onToggle: () => void
  onDelete: () => void
}) {
  const isDone = task.status === 'done'
  const overdue = !isDone && !!task.due && task.due < today
  return (
    <li className={`surface flex items-center gap-3 rounded-card p-4 ${isDone ? 'opacity-70' : ''}`}>
      <button
        type="button"
        aria-label="Cambiar estado"
        onClick={onToggle}
        disabled={!canEdit}
        className="grid size-11 shrink-0 place-items-center rounded-full border border-hairline-strong text-ink md:size-9 disabled:opacity-50"
      >
        {isDone ? '✓' : '○'}
      </button>
      <div className="min-w-0 flex-1">
        <b className={`block break-words font-medium text-ink ${isDone ? 'line-through' : ''}`}>{task.title}</b>
        <small className="text-caption text-ink-2">
          {task.due || 'Sin vencimiento'}
          {overdue ? ' · Vencida' : ''}
        </small>
      </div>
      <button
        type="button"
        aria-label="Eliminar tarea"
        onClick={onDelete}
        disabled={!canEdit}
        className="grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:text-ink disabled:opacity-50 md:size-9"
      >
        ×
      </button>
    </li>
  )
}
