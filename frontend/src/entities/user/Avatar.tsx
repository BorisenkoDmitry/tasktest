import {sessionApi} from './session'
import type { User } from './index'

function useAvatar(user: User) {
  const photo=user.photo
  const avatar=sessionApi.useAvatarQuery(photo?.path??'',{skip:!photo})
  return photo?avatar.currentData:null
}
export function Avatar({ user }: { user: User }) {
  const src = useAvatar(user)
  return src ? (
    <img alt="Фото профиля" className="avatar" src={src} />
  ) : (
    <span className="avatar" aria-hidden="true">
      {user.firstName?.[0]}
      {user.lastName?.[0]}
    </span>
  )
}
