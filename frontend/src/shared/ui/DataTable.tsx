import {
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'

export function DataTable<T extends { id: string | number }>({
  rows,
  columns,
  caption,
}: {
  rows: T[]
  columns: ColumnDef<T>[]
  caption: string
}) {
  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (row) => String(row.id),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableMultiSort: false,
  })
  return (
    <div className="table-box">
      <table aria-label={caption}>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((h) => {
                const sort = h.column.getIsSorted()
                const label = flexRender(h.column.columnDef.header, h.getContext())
                const Icon = sort === 'asc' ? ArrowUp : sort === 'desc' ? ArrowDown : ArrowUpDown
                return (
                  <th
                    key={h.id}
                    aria-sort={sort ? (sort === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    {h.column.getCanSort() ? (
                      <button onClick={h.column.getToggleSortingHandler()}>
                        {label}
                        <Icon size={14} />
                      </button>
                    ) : (
                      label
                    )}
                  </th>
                )
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
