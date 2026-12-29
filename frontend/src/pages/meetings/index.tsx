import { useSearchParams } from 'react-router'
import { MeetingList } from '../../features/browse'
import { TaskBoard } from '../../features/tasks'
import { PageHeading } from '../../shared/ui/PageHeading'
export function MeetingsPage() {
  const [params, setParams] = useSearchParams()
  const tasks = params.get('tab') === 'tasks'
  return (
    <>
      <PageHeading
        title="Встречи"
        subtitle={
          tasks
            ? 'Задачи из последних версий встреч. Ближайшие сроки вверху.'
            : 'Откройте встречу, чтобы посмотреть итоги и предыдущие версии.'
        }
        create
      />
      <nav className="switch" aria-label="Содержание">
        <button aria-pressed={!tasks} onClick={() => setParams({})}>
          Все встречи
        </button>
        <button aria-pressed={tasks} onClick={() => setParams({ tab: 'tasks' })}>
          Задачи
        </button>
      </nav>
      {tasks ? <TaskBoard /> : <MeetingList />}
    </>
  )
}
