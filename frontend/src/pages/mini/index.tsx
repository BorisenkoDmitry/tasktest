import { Link, Routes, Route, Navigate } from 'react-router'
import { useLaunch } from '../../features/max-launch/useLaunch'
import { MeetingsPage } from '../meetings'
import { MeetingPage } from '../meeting'
export function Mini() {
  const state = useLaunch(location.pathname.split('/')[2])
  if (state === 'pending') return <p className="center">Проверяем запуск MAX…</p>
  if (state === 'error')
    return (
      <p className="center" role="alert">
        Откройте мини-приложение заново из привязанного личного чата MAX.
      </p>
    )
  return (
    <main className="desk mini">
      <nav className="switch" aria-label="Разделы MAX">
        <Link to="/meetings">Встречи</Link>
        <Link to="/meetings?tab=tasks">Задачи</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Navigate to="/meetings" replace />} />
        <Route path="new" element={<MeetingPage />} />
        <Route path="meetings/:id" element={<MeetingPage />} />
        <Route path="history/:id" element={<MeetingPage history />} />
        <Route path="meetings" element={<MeetingsPage />} />
        <Route path="*" element={<Navigate to="/meetings" replace />} />
      </Routes>
    </main>
  )
}
