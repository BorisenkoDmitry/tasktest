import { server } from '../../shared/api/store'
import { requestApi } from '../../shared/api/client'
import type { Meeting, Version, ListRow } from './index'

export const meetingsApi = server.injectEndpoints({
  endpoints: (b) => ({
    meeting: b.query<Meeting | Version, { id: string; archive: boolean }>({
      query: ({ id, archive }) => requestApi((archive ? 'meetings/history/' : 'meetings/') + id),
      providesTags: (entry) => (entry?.result ? [{ type: 'Result', id: entry.result.id }] : []),
    }),
    rows: b.query<ListRow[], void>({
      query: () => requestApi('meetings'),
      providesTags: ['Rows'],
    }),
  }),
})
export function useMeeting(id: string, archive: boolean) {
  const query = meetingsApi.useMeetingQuery(
    { id, archive },
    { skip: !id, refetchOnMountOrArgChange: 15 },
  )
  return { ...query, data: query.currentData }
}
export const useRows = meetingsApi.useRowsQuery
export function putMeeting(record: Meeting) {
  return meetingsApi.util.upsertQueryEntries([
    { endpointName: 'meeting', arg: { id: record.id, archive: false }, value: record },
  ])
}
export const refreshRows = () => meetingsApi.util.invalidateTags(['Rows', 'Tasks'])
export const refreshTasks = (id: string) =>
  meetingsApi.util.invalidateTags(['Rows', 'Tasks', { type: 'Result', id }])
