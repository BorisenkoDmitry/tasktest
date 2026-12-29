import { DeadlineFields } from './DeadlineFields'
import { lanes } from '../model/board'
import { useForm } from 'react-hook-form'
import type { TaskFields } from '../../../entities/meeting'
import type { TaskActions } from '../model/useTasks'

export function TaskForm({ actions: a }: { actions: TaskActions }) {
  const task = a.editing === 'new' ? null : a.editing
  const {
    setValue,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<TaskFields>({
    defaultValues: {
      status: task?.status ?? (task?.done ? 'done' : 'todo'),
      text: task?.text ?? '',
      assignee: task?.assignee ?? '',
      deadline: task?.deadline ?? '',
    },
  })
  return (
    <form
      className="task-edit"
      onSubmit={handleSubmit((values) =>
        a.save({
          status: values.status,
          text: values.text.trim(),
          assignee: values.assignee?.trim() || null,
          deadline: values.deadline?.trim() || null,
        }),
      )}
    >
      <label>
        Задача
        <input
          autoFocus
          maxLength={700}
          {...register('text', { validate: (s) => !!s.trim() || 'Введите задачу' })}
        />
      </label>
      {errors.text && <small role="alert">{errors.text.message}</small>}
      <div className="pair">
        <label>
          Ответственный
          <input maxLength={120} {...register('assignee')} />
        </label>
        <label>
          Срок
          <input maxLength={120} placeholder="Завтра в обед" {...register('deadline')} />
        </label>
      </div>
      <label>
        Статус
        <select aria-label="Статус" {...register('status')}>
          {Object.entries(lanes).map(([id, title]) => (
            <option key={id} value={id}>
              {title}
            </option>
          ))}
        </select>
      </label>
      <DeadlineFields task={task} setValue={setValue} />
      <div className="actions">
        <button type="button" disabled={a.busy} onClick={() => a.start(null)}>
          Отмена
        </button>
        <button className="primary" disabled={a.busy}>
          {a.busy ? 'Сохраняем…' : 'Сохранить'}
        </button>
      </div>
    </form>
  )
}
