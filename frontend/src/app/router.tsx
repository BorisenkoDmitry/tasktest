import { Routes, Route, Navigate, Outlet } from 'react-router'
import { useSession } from '../entities/user'
import { lazy, Suspense } from 'react'
import { Mini } from '../pages/mini'
import { Workspace } from '../pages/workspace'
const AuthPage = lazy(() => import('../pages/auth').then((m) => ({ default: m.AuthPage })))

function Gate({ guest = false }: { guest?: boolean }) {
  const session = useSession()
  if (session.isLoading)
    return (
      <main className="center" role="status">
        Проверяем сессию…
      </main>
    )
  if (session.isError)
    return (
      <main className="center">
        <p role="alert">Не удалось проверить сессию.</p>
        <button className="primary" onClick={() => session.refetch()}>
          Повторить
        </button>
      </main>
    )
  if (guest && session.data) return <Navigate to="/" replace />
  if (!guest && !session.data) return <Navigate to="/auth/login" replace />
  return <Outlet />
}
export function Router() {
  if (location.pathname.startsWith('/max/')) return <Mini />
  return (
    <Suspense
      fallback={
        <main className="center" role="status">
          Загружаем…
        </main>
      }
    >
      <Routes>
        <Route element={<Gate guest />}>
          <Route path="/auth/login" element={<AuthPage mode="login" />} />
          <Route path="/auth/register" element={<AuthPage mode="register" />} />
          <Route path="/auth/forgot" element={<AuthPage mode="forgot" />} />
        </Route>
        <Route path="/confirm-email" element={<AuthPage mode="confirm" />} />
        <Route path="/password-change" element={<AuthPage mode="reset" />} />
        <Route element={<Gate />}>
          <Route path="/*" element={<Workspace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
