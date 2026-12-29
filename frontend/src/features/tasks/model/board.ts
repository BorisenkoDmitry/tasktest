import { useState } from 'react'
import { server } from '../../../shared/api/store'
import { requestApi } from '../../../shared/api/client'
import type { Task } from '../../../entities/meeting'
import { useTasks } from './useTasks'

export type BoardTask = Task & {
  resultId: string
  meetingId: string
  title: string
  status: 'todo' | 'doing' | 'done'
}
type Comment = { id: string; body: string; author: string; createdAt: string }
export const taskApi = server.injectEndpoints({
  endpoints: (b) => ({
    tasks: b.query<BoardTask[], void>({
      query: () => requestApi('tasks'),
      providesTags: ['Tasks'],
    }),
    comments: b.query<Comment[], string>({
      query: (id) => requestApi('tasks/' + id + '/comments'),
      providesTags: (_, __, id) => [{ type: 'Comments', id }],
    }),
    comment: b.mutation<{ id: string }, { id: string; body: string }>({
      query: ({ id, body }) => requestApi('tasks/' + id + '/comments', 'POST', { body }),
      invalidatesTags: (_, err, { id }) => (err ? [] : [{ type: 'Comments', id }]),
    }),
  }),
})
export function useThread(id: string) {
  const query = taskApi.useCommentsQuery(id, {
    pollingInterval: 15000,
    refetchOnMountOrArgChange: true,
  })
  const [post, state] = taskApi.useCommentMutation()
  const [draft, setDraft] = useState('')
  function submit() {
    if (!draft.trim() || state.isLoading) return
    return post({ id, body: draft.trim() }).then((response) => {
      if (response.data) setDraft('')
    })
  }
  return { query, draft, setDraft, submit, state }
}
export const lanes = { todo: 'К выполнению', doing: 'В работе', done: 'Готово' }
export function useBoard() {
  const query = taskApi.useTasksQuery(undefined, { refetchOnMountOrArgChange: true })
  const actions = useTasks()
  const [kanban, toggle] = useState(false)
  const rows = query.data ?? []
  function move(id: string, status: string) {
    const task = rows.find((t) => t.id === id)
    if (task && !actions.busy && task.status !== status) actions.move(task, status)
  }
  return { rows, query, actions, kanban, toggle, move }
}
export type Board = ReturnType<typeof useBoard>
