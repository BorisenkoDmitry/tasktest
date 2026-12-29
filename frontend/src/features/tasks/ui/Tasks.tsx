import { TaskThread } from './TaskThread'
import { Deadline } from './Deadline'
import { deadlineKey } from '../../../entities/meeting/deadline'
import { CheckSquare, Plus, Pencil } from 'lucide-react'
import { type ColumnDef } from '@tanstack/react-table'
import { DataTable } from '../../../shared/ui/DataTable'
import { type Task, type Result } from '../../../entities/meeting'
import { useTasks, type TaskActions } from '../model/useTasks'
import { TaskForm } from './TaskForm'

function columns(actions: TaskActions, readOnly: boolean): ColumnDef<Task>[] {
  return [
    {
      accessorKey: 'text',
      header: 'Задача',
      cell: ({ row: { original: t } }) => (
        <div className="task-text">
          <input
            type="checkbox"
            aria-label={'Выполнено: ' + t.text}
            checked={t.done}
            disabled={readOnly || actions.busy || !!actions.editing}
            onChange={() => actions.toggle(t)}
          />
          <span className={t.done ? 'done' : ''}>{t.text}</span>
          {!readOnly && (
            <button
              aria-label={'Изменить: ' + t.text}
              disabled={actions.busy || !!actions.editing}
              onClick={() => actions.start(t)}
            >
              <Pencil size={15} />
            </button>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'assignee',
      header: 'Ответственный',
      cell: (c) => c.row.original.assignee || '—',
    },
    {
      id: 'deadline',
      accessorFn: deadlineKey,
      sortUndefined: 'last',
      sortingFn: 'basic',
      header: 'Срок',
      cell: (c) => <Deadline task={c.row.original} />,
    },
  ]
}
export function Tasks({ result, readOnly }: { result: Result; readOnly: boolean }) {
  const a = useTasks(result)
  return (
    <section className="tasks">
      <h2>
        <CheckSquare />
        Задачи <span className="count">{result.tasks.length}</span>
      </h2>
      {result.tasks.length ? (
        <DataTable
          caption="Задачи встречи"
          rows={[...result.tasks].sort((a, b) =>
            (deadlineKey(a) ?? '99999').localeCompare(deadlineKey(b) ?? '99999'),
          )}
          columns={columns(a, readOnly)}
        />
      ) : (
        <p className="muted">На встрече задачи не обсуждали.</p>
      )}
      {a.error && <small role="alert">{a.error}</small>}
      {!readOnly &&
        (a.editing ? (
          <>
            <TaskForm actions={a} />
            {a.editing !== 'new' && <TaskThread id={a.editing.id} />}
          </>
        ) : (
          <button className="action gold" disabled={a.busy} onClick={() => a.start('new')}>
            <Plus />
            Добавить задачу
          </button>
        ))}
    </section>
  )
}
