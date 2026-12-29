import { Link } from 'react-router'
import { useEffect, useRef } from 'react'
import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '../../../shared/ui/DataTable'
import { deadlineKey } from '../../../entities/meeting/deadline'
import { Deadline } from './Deadline'
import { TaskForm } from './TaskForm'
import { TaskThread } from './TaskThread'
import { lanes, useBoard, type Board, type BoardTask } from '../model/board'
import type { TaskActions } from '../model/useTasks'

type Props = { item: BoardTask; board: Board }
function State({ item, board }: Props) {
  return (
    <select
      value={item.status}
      aria-label={'Статус: ' + item.text}
      disabled={board.actions.busy}
      onChange={(e) => board.move(item.id, e.target.value)}
    >
      {Object.entries(lanes).map(([id, title]) => (
        <option key={id} value={id}>
          {title}
        </option>
      ))}
    </select>
  )
}
function Title({ item, board }: Props) {
  return (
    <div className="card-title">
      <button onClick={() => board.actions.start(item)}>{item.text}</button>
      <Link to={'/meetings/' + item.meetingId}>{item.title}</Link>
    </div>
  )
}
function columns(board: Board): ColumnDef<BoardTask>[] {
  return [
    {
      id: 'text',
      accessorFn: (t) => t.text,
      header: 'Задача',
      cell: (c) => <Title item={c.row.original} board={board} />,
    },
    {
      accessorKey: 'assignee',
      header: 'Ответственный',
      cell: (c) => c.row.original.assignee || '—',
    },
    {
      id: 'deadline',
      header: 'Срок',
      accessorFn: deadlineKey,
      sortUndefined: 'last',
      sortingFn: 'basic',
      cell: (c) => <Deadline task={c.row.original} />,
    },
    {
      id: 'status',
      accessorFn: (t) => Object.keys(lanes).indexOf(t.status),
      sortingFn: 'basic',
      header: 'Статус',
      cell: (c) => <State item={c.row.original} board={board} />,
    },
  ]
}
function Kanban({ board }: { board: Board }) {
  return (
    <div className="lanes">
      {Object.entries(lanes).map(([key, title]) => (
        <section
          key={key}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            board.move(e.dataTransfer.getData('text/plain'), key)
          }}
        >
          <h2>{title}</h2>
          {board.rows
            .filter((t) => t.status === key)
            .map((t) => (
              <article
                draggable
                key={t.id}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
              >
                <Title item={t} board={board} />
                {t.assignee && <span>{t.assignee}</span>}
                <Deadline task={t} />
                <State item={t} board={board} />
              </article>
            ))}
        </section>
      ))}
    </div>
  )
}
function TaskDialog({ actions: a }: { actions: TaskActions }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  if (!a.editing || a.editing === 'new') return null
  return (
    <dialog ref={ref} onCancel={() => a.start(null)} aria-label="Карточка задачи">
      <h2>Карточка задачи</h2>
      <button
        type="button"
        className="close-dialog"
        aria-label="Закрыть"
        onClick={() => a.start(null)}
      >
        ×
      </button>
      <TaskForm actions={a} />
      {a.error && <p role="alert">{a.error}</p>}
      <TaskThread id={a.editing.id} />
    </dialog>
  )
}
export function TaskBoard() {
  const board = useBoard()
  const { actions, query, rows, kanban, toggle } = board
  return (
    <section className="panel board">
      <div className="switch">
        <button aria-pressed={!kanban} onClick={() => toggle(false)}>
          Таблица
        </button>
        <button aria-pressed={kanban} onClick={() => toggle(true)}>
          Канбан
        </button>
      </div>
      {query.isLoading ? (
        <p role="status">Загружаем задачи…</p>
      ) : query.isError ? (
        <button onClick={() => query.refetch()}>Не удалось загрузить задачи. Повторить</button>
      ) : !rows.length ? (
        <p className="muted">Задач пока нет.</p>
      ) : kanban ? (
        <Kanban board={board} />
      ) : (
        <DataTable rows={rows} columns={columns(board)} caption="Все задачи" />
      )}
      {actions.editing ? (
        <TaskDialog actions={actions} />
      ) : (
        actions.error && <p role="alert">{actions.error}</p>
      )}
    </section>
  )
}
