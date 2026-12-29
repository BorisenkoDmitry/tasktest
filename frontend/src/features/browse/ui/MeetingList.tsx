import { calendarDate } from '../../../entities/meeting/deadline'
import { Link } from 'react-router'
import { Search, CalendarDays } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '../../../shared/ui/DataTable'
import { localDate, type ListRow } from '../../../entities/meeting'
import { useBrowse } from '../model/useBrowse'
import { message } from '../../../shared/api/errors'

const columns: ColumnDef<ListRow>[] = [
  {
    accessorKey: 'title',
    header: 'Встреча',
    cell: ({ row: { original: r } }) => (
      <div>
        <Link className="row-link" to={'/meetings/' + r.id}>
          {r.title}
        </Link>
        {r.meetingDate && (
          <div className="meeting-day">Дата встречи · {calendarDate(r.meetingDate)}</div>
        )}
      </div>
    ),
  },
  {
    accessorKey: 'updatedAt',
    header: 'Изменено',
    cell: ({ row: { original: r } }) => <time>{localDate(r.updatedAt!)}</time>,
  },
  {
    accessorKey: 'summary',
    header: 'Резюме',
    cell: ({ row: { original: r } }) =>
      r.summary ? (
        <div className="preview">{r.summary}</div>
      ) : (
        <span className="draft">Черновик</span>
      ),
  },
  {
    accessorKey: 'total',
    header: 'Задачи',
    cell: ({ row: { original: r } }) =>
      !r.summary ? '—' : r.total ? r.completed + ' из ' + r.total : 'Нет задач',
  },
]
export function MeetingList() {
  const { rows, search, setSearch, query } = useBrowse()
  const caption = 'Мои встречи'
  return (
    <section className="panel list">
      <header className="panel-head">
        <h2>
          <CalendarDays />
          {caption}
        </h2>
        <div className="search">
          <Search size={17} />
          <input
            aria-label="Поиск"
            placeholder="Поиск по встречам"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </header>
      {query.isLoading ? (
        <p role="status">Загружаем…</p>
      ) : query.isError ? (
        <p role="alert">
          {message(query.error)}{' '}
          <button className="gold" onClick={() => query.refetch()}>
            Повторить
          </button>
        </p>
      ) : rows.length ? (
        <DataTable rows={rows} columns={columns} caption={caption} />
      ) : (
        <div className="blank">
          {search.trim() ? (
            <>
              <p>Совпадений нет.</p>
              <button className="gold" onClick={() => setSearch('')}>
                Очистить поиск
              </button>
            </>
          ) : (
            <>
              <p>Здесь будут ваши расшифровки, резюме и задачи.</p>
              <Link className="primary" to="/">
                Новая встреча
              </Link>
            </>
          )}
        </div>
      )}
    </section>
  )
}
