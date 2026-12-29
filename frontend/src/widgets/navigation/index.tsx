import { NavLink, Link } from 'react-router'
import { CalendarDays, Plug, LogOut, Settings, Plus, Users } from 'lucide-react'
import { Brand } from '../../shared/ui/Brand'
import { useNavigation } from './model/useNavigation'
import { Avatar } from '../../entities/user/Avatar'
export function Navigation() {
  const { user, logout, pending, error } = useNavigation()
  return (
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Разделы">
        <NavLink end to="/">
          <Plus />
          Новая встреча
        </NavLink>
        <NavLink to="/meetings">
          <CalendarDays />
          Встречи
        </NavLink>
        <NavLink to="/integrations">
          <Plug />
          Интеграции
        </NavLink>
        {user.role?.id === 1 && (
          <NavLink to="/users">
            <Users />
            Пользователи
          </NavLink>
        )}
      </nav>
      <div className="account">
        <Link to="/profile" className="identity" aria-label="Настройки профиля">
          <Avatar user={user} />
          <span>
            <b>{user.firstName}</b>
            <span>{user.email}</span>
          </span>
          <Settings size={19} />
        </Link>
        <button className="action" disabled={pending} onClick={logout}>
          <LogOut />
          Выйти
        </button>
        {error && <small role="alert">{error}</small>}
      </div>
    </aside>
  )
}
