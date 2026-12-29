import { Link } from 'react-router'
import { MailCheck, CheckCircle2 } from 'lucide-react'
import type { Mode } from '../model/useAuth'
export function AuthNotice({ mode }: { mode: Mode }) {
  const mail = mode === 'register' || mode === 'forgot'
  return (
    <div className="notice">
      {mail ? <MailCheck size={44} /> : <CheckCircle2 size={44} />}
      <h1>
        {mail ? 'Проверьте почту' : mode === 'confirm' ? 'Почта подтверждена' : 'Пароль изменён'}
      </h1>
      <p className="sub">
        {mode === 'register'
          ? 'В письме есть ссылка для подтверждения регистрации. Откройте её и подтвердите почту.'
          : mode === 'forgot'
            ? 'Если аккаунт существует, вы получите письмо со ссылкой для смены пароля.'
            : 'Теперь можно войти в аккаунт.'}
      </p>
      {mail && import.meta.env.DEV && (
        <a className="primary" href="http://localhost:8025" target="_blank" rel="noreferrer">
          Открыть локальную почту
        </a>
      )}
      <Link className="switch" to="/auth/login">
        Перейти ко входу
      </Link>
    </div>
  )
}
