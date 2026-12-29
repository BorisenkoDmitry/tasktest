import type { Task } from '../../../entities/meeting'
import { formattedDeadline } from '../../../entities/meeting/deadline'

export function Deadline({ task }: { task: Task }) {
  const { day, time } = formattedDeadline(task)
  if (!day && !time) return <>—</>
  return (
    <span className="deadline" title={task.deadline ?? undefined}>
      {day && <span>{day}</span>}
      {time && <span className="time">{time}</span>}
    </span>
  )
}
