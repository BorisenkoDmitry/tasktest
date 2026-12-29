import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { Field } from '../../../shared/ui/Field'
import { useAuth, type Mode } from '../model/useAuth'
import { AuthNotice } from './AuthNotice'

const copy = {
  login: ['Вход в аккаунт', 'Войдите, чтобы продолжить работу со встречами.', 'Войти'],
  register: [
    'Создать аккаунт',
    'Укажите имя и фамилию. Для входа понадобятся почта и пароль.',
    'Зарегистрироваться',
  ],
  forgot: ['Забыли пароль?', 'Отправим ссылку для смены пароля на вашу почту.', 'Отправить ссылку'],
  reset: ['Новый пароль', 'Придумайте новый пароль для входа в Next Step.', 'Сохранить пароль'],
  confirm: [
    'Подтверждение почты',
    'Подтвердите адрес, чтобы войти в Next Step.',
    'Подтвердить почту',
  ],
}
export function AuthForm({ mode }: { mode: Mode }) {
  const { register, errors, busy, done, submit } = useAuth(mode)
  const [title, subtitle, action] = copy[mode]
  if (done && mode !== 'login') return <AuthNotice mode={mode} />
  return (
    <>
      <h1>{title}</h1>
      <p className="sub">{subtitle}</p>
      <form onSubmit={submit} noValidate>
        {mode === 'register' && (
          <div className="pair">
            <Field
              label="Имя"
              autoComplete="given-name"
              placeholder="Анна"
              {...register('firstName')}
              error={errors.firstName?.message}
            />
            <Field
              label="Фамилия"
              autoComplete="family-name"
              placeholder="Крылова"
              {...register('lastName')}
              error={errors.lastName?.message}
            />
          </div>
        )}
        {['login', 'register', 'forgot'].includes(mode) && (
          <Field
            label="Электронная почта"
            placeholder="name@example.com"
            type="email"
            autoComplete="email"
            {...register('email')}
            error={errors.email?.message}
          />
        )}
        {mode === 'login' && (
          <Link className="forgot" to="/auth/forgot">
            Забыли пароль?
          </Link>
        )}
        {['login', 'register', 'reset'].includes(mode) && (
          <Field
            label={mode === 'reset' ? 'Новый пароль' : 'Пароль'}
            placeholder={mode === 'login' ? 'Введите пароль' : 'Не менее 8 символов'}
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            {...register('password')}
            error={errors.password?.message}
          />
        )}
        {errors.root && <small role="alert">{errors.root.message}</small>}
        <button className="primary" disabled={busy}>
          {busy ? 'Подождите…' : action}
          {!busy && <ArrowRight size={19} />}
        </button>
      </form>
      <div className="switch">
        {mode === 'login' ? (
          <>
            Нет аккаунта? <Link to="/auth/register">Зарегистрироваться</Link>
          </>
        ) : (
          <>
            Уже есть аккаунт? <Link to="/auth/login">Войти</Link>
          </>
        )}
      </div>
    </>
  )
}
