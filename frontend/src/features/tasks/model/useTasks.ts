import { useCommand } from '../../../shared/api/store'
import { useState } from 'react'
import { requestApi } from '../../../shared/api/client'
import { message } from '../../../shared/api/errors'
import { refreshTasks, type Result, type Task, type TaskFields } from '../../../entities/meeting'

export function useTasks(result?: Result) {
  const [send, action] = useCommand()
  const [editing, edit] = useState<Task | 'new' | null>(null)
  function run(data: { task: Task; status?: string } | { fields: TaskFields }) {
    const command =
      'task' in data
        ? requestApi(
            'tasks/' + data.task.id + '/state',
            'PATCH',
            data.status ? { status: data.status } : { done: !data.task.done },
          )
        : editing === 'new' && result
          ? requestApi('tasks/result/' + result.id, 'POST', data.fields)
          : editing && editing !== 'new'
            ? requestApi('tasks/' + editing.id, 'PATCH', data.fields)
            : null
    if (!command) return
    return send((dispatch) =>
      dispatch(command).then(() => {
        const task = 'task' in data ? data.task : editing === 'new' ? null : editing
        dispatch(refreshTasks(result?.id ?? task?.resultId ?? ''))
        edit(null)
      }),
    )
  }
  function start(task: typeof editing) {
    action.reset()
    edit(task)
  }
  return {
    move: (task: Task, status: string) => run({ task, status }),
    editing,
    start,
    busy: action.isLoading,
    error: action.isError ? message(action.error) : '',
    toggle: (task: Task) => run({ task }),
    save: (fields: TaskFields) => run({ fields }),
  }
}
export type TaskActions = ReturnType<typeof useTasks>
