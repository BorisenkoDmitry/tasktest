import { Identity, Password } from '../../features/profile'
import { useCurrentUser } from '../../entities/user'
import { PageHeading } from '../../shared/ui/PageHeading'
export function ProfilePage() {
  const user = useCurrentUser()
  return (
    <>
      <PageHeading
        title="Настройки профиля"
        subtitle={user.email + ' · ' + (user.role.id === 1 ? 'Администратор' : 'Участник')}
      />
      <div className="split">
        <Identity />
        <Password />
      </div>
    </>
  )
}
