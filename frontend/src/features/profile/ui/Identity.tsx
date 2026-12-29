import { Field } from '../../../shared/ui/Field'
import { useIdentity } from '../model/useProfile'
import { Photo } from './Photo'

export function Identity() {
  const { form, submit, busy, error, success } = useIdentity()
  const { errors } = form.formState
  return (
    <section className="panel settings">
      <h2>Личные данные</h2>
      <Photo />
      <form onSubmit={submit} noValidate>
        <Field
          label="Имя"
          autoComplete="given-name"
          {...form.register('firstName')}
          error={errors.firstName?.message}
        />
        <Field
          label="Фамилия"
          autoComplete="family-name"
          {...form.register('lastName')}
          error={errors.lastName?.message}
        />
        {error && <small role="alert">{error}</small>}
        {success && <span role="status">Изменения сохранены.</span>}
        <button className="primary" disabled={busy || !form.formState.isDirty}>
          {busy ? 'Сохраняем…' : 'Сохранить изменения'}
        </button>
      </form>
    </section>
  )
}
