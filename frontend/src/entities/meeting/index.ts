export interface TaskFields {
  status?: 'todo' | 'doing' | 'done'
  text: string
  assignee: string | null
  deadline: string | null
}
export interface Task extends TaskFields {
  id: string
  deadlineRange?: {
    startDate: string | null
    endDate: string | null
    startTime: string | null
    endTime: string | null
    approximate: boolean
  } | null
  resultId?: string
  done: boolean
}
export interface Result {
  id: string
  generatedAt: string
  summary: string
  tasks: Task[]
}
export interface Meeting {
  id: string
  title: string
  transcript: string
  meetingDate: string
  versions?: Pick<Result, 'id' | 'generatedAt'>[]
  revision: number
  result: Result | null
}
export interface Version extends Omit<Meeting, 'revision' | 'result'> {
  result: Result
}
export interface ListRow {
  id: string
  title: string
  summary: string | null
  total: number
  meetingDate?: string
  generatedAt: string | null
  updatedAt?: string
  createdAt?: string
  completed?: number
  meetingId?: string
}
export function localDate(value: string) {
  return new Date(value).toLocaleString('ru-RU', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
export { useMeeting, useRows, putMeeting, refreshRows, refreshTasks } from './api'
