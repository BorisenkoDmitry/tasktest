import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { useAppDispatch, useAppSelector } from '../../../shared/store/hooks'
import { useRows } from '../../../entities/meeting'
const initialState = { meetings: '' }
const slice = createSlice({
  name: 'lists',
  initialState,
  reducers: {
    filter: (s, a: PayloadAction<{ view: keyof typeof initialState; value: string }>) => {
      s[a.payload.view] = a.payload.value
    },
    reset: () => initialState,
  },
})
export const lists = slice.reducer
export const clearLists = slice.actions.reset
export function useBrowse() {
  const view = 'meetings'
  const query = useRows(undefined, { refetchOnMountOrArgChange: true })
  const dispatch = useAppDispatch()
  const search = useAppSelector((s) => s.lists[view])
  const needle = search.trim().toLowerCase()
  const rows =
    query.data?.filter((row) =>
      [row.title, row.summary].join(' ').toLowerCase().includes(needle),
    ) ?? []
  return {
    query,
    rows,
    search,
    setSearch: (value: string) => dispatch(slice.actions.filter({ view, value })),
  }
}
