import type { ColumnDef } from '@tanstack/react-table'
import { DataTable } from '../../shared/ui/DataTable'
import { PageHeading } from '../../shared/ui/PageHeading'
import type { User } from '../../entities/user'
import { useUsers } from './model/useUsers'

const statuses: Record<number, string> = {
  1: 'Активен',
  2: 'Ожидает подтверждения',
  3: 'Заблокирован',
}
export function UsersPage() {
  const { page, go, list, pending, error, toggle } = useUsers()
  const columns: ColumnDef<User>[] = [
    { accessorKey: 'email', header: 'Почта' },
    {
      accessorKey: 'firstName',
      header: 'Имя',
      cell: (c) => c.row.original.firstName + ' ' + c.row.original.lastName,
    },
    {
      accessorKey: 'role.id',
      header: 'Роль',
      cell: (c) => (c.row.original.role.id === 1 ? 'Администратор' : 'Участник'),
    },
    { accessorKey: 'status.id', header: 'Статус', cell: (c) => statuses[c.row.original.status.id] },
    {
      id: 'access',
      header: 'Доступ',
      cell: ({ row: { original: u } }) =>
        u.role.id === 2 && u.status.id !== 2 ? (
          <button disabled={pending} className="gold" onClick={() => toggle(u)}>
            {u.status.id === 3 ? 'Разблокировать' : 'Заблокировать'}
          </button>
        ) : (
          '—'
        ),
    },
  ]
  return (
    <>
      <PageHeading title="Пользователи" subtitle="Управление доступом к аккаунтам" />
      <section className="panel list">
        {error && <small role="alert">{error}</small>}
        {list.isLoading ? (
          <p>Загружаем пользователей…</p>
        ) : (
          list.data && <DataTable rows={list.data.data} columns={columns} caption="Пользователи" />
        )}
        <div className="actions">
          <button disabled={page <= 1} onClick={() => go(page - 1)}>
            Назад
          </button>
          <span>{page}</span>
          <button disabled={!list.data?.hasNextPage} onClick={() => go(page + 1)}>
            Далее
          </button>
        </div>
      </section>
    </>
  )
}
