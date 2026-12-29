import { useState } from 'react'
import type { Task, TaskFields } from '../../../entities/meeting'
import type { UseFormSetValue } from 'react-hook-form'

export function useDeadline(task: Task | null, setValue: UseFormSetValue<TaskFields>) {
  const range = task?.deadlineRange
  const [dates, update] = useState({
    start: range?.startDate ?? '',
    end: range?.endDate === range?.startDate ? '' : (range?.endDate ?? ''),
    from: range?.startTime ?? '',
    to: range?.startTime === range?.endTime ? '' : (range?.endTime ?? ''),
    after: !!range?.startTime && !range?.endTime,
  })
  function change(patch: Partial<typeof dates>) {
    const next = { ...dates, ...patch }
    update(next)
    const { start, end, from, to, after } = next
    const day = [start, end].filter(Boolean).join(' – ')
    const clock =
      from && to ? from + '–' + to : from ? (after ? 'после ' : 'в ') + from : to ? 'до ' + to : ''
    setValue('deadline', [day, clock].filter(Boolean).join(' '), { shouldDirty: true })
  }
  return { dates, change }
}
