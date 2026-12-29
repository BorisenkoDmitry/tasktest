import { Navigate, Routes, Route } from 'react-router'
import { useCurrentUser } from '../../entities/user'
import { Navigation } from '../../widgets/navigation'
import { lazy, Suspense } from 'react'
import { MeetingPage } from '../meeting'
import { IntegrationsPage } from '../integrations'
import { MeetingsPage } from '../meetings'
const ProfilePage = lazy(() => import('../profile').then((m) => ({ default: m.ProfilePage })))
const UsersPage = lazy(() => import('../users').then((m) => ({ default: m.UsersPage })))

export function Workspace() {
  const user = useCurrentUser()
  return (
    <div className="workspace" key={user.id}>
      <Navigation />
      <main className="desk">
        <Suspense fallback={<p role="status">Загружаем…</p>}>
          <Routes>
            <Route path="/" element={<MeetingPage />} />
            <Route path="/meetings" element={<MeetingsPage />} />
            <Route path="/meetings/:id" element={<MeetingPage />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
            <Route path="/history/:id" element={<MeetingPage history />} />
            <Route path="/profile" element={<ProfilePage />} />
            {user.role?.id === 1 && <Route path="/users" element={<UsersPage />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}
