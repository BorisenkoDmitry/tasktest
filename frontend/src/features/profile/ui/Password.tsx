import { Field } from '../../../shared/ui/Field'
import { usePassword } from '../model/useProfile'
export function Password() {
  const { form, submit, busy, success, error } = usePassword()
  const { errors } = form.formState
  return (
    <section className="panel settings">
      <h2>Смена пароля</h2>
      <form onSubmit={submit} noValidate>
        <Field
          label="Текущий пароль"
          type="password"
          autoComplete="current-password"
          {...form.register('oldPassword')}
          error={errors.oldPassword?.message}
        />
        <Field
          label="Новый пароль"
          type="password"
          autoComplete="new-password"
          placeholder="Не менее 8 символов"
          {...form.register('password')}
          error={errors.password?.message}
        />
        <Field
          label="Повторите пароль"
          type="password"
          autoComplete="new-password"
          {...form.register('repeat')}
          error={errors.repeat?.message}
        />
        {error && <small role="alert">{error}</small>}
        {success && <span role="status">Пароль изменён. Остальные сессии завершены.</span>}
        <button className="primary" disabled={busy}>
          {busy ? 'Сохраняем…' : 'Изменить пароль'}
        </button>
      </form>
    </section>
  )
}
