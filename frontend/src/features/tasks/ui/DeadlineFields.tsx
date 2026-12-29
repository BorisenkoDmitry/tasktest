import type { UseFormSetValue } from 'react-hook-form'
import type { Task, TaskFields } from '../../../entities/meeting'
import { useDeadline } from '../model/useDeadline'

export function DeadlineFields({
  task,
  setValue,
}: {
  task: Task | null
  setValue: UseFormSetValue<TaskFields>
}) {
  const { dates: d, change } = useDeadline(task, setValue)
  return (
    <details className="deadline-edit">
      <summary>Выбрать дату и время</summary>
      <div className="pair">
        <label>
          Дата начала
          <input
            type="date"
            value={d.start}
            max={d.end || '9999-12-31'}
            onChange={(e) => change({ start: e.target.value })}
          />
        </label>
        <label>
          Дата окончания
          <input
            type="date"
            value={d.end}
            min={d.start}
            onChange={(e) => change({ end: e.target.value })}
          />
        </label>
        <label>
          Время
          <input type="time" value={d.from} onChange={(e) => change({ from: e.target.value })} />
        </label>
        <label>
          До
          <input
            type="time"
            min={!d.end || d.start === d.end ? d.from : undefined}
            value={d.to}
            onChange={(e) => change({ to: e.target.value })}
          />
        </label>
      </div>
      {d.from && !d.to && (
        <label className="after-time">
          <input
            type="checkbox"
            checked={d.after}
            onChange={(e) => change({ after: e.target.checked })}
          />
          После указанного времени
        </label>
      )}
    </details>
  )
}
