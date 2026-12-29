import { Camera } from 'lucide-react'
import { Avatar } from '../../../entities/user/Avatar'
import { usePhoto } from '../model/useProfile'

export function Photo() {
  const { user, change, busy, error } = usePhoto()
  return (
    <div>
      <div className="photo">
        <Avatar user={user} />
        <div>
          <label className="gold action">
            <Camera />
            {busy ? 'Обновляем…' : 'Загрузить фото'}
            <input
              className="sr"
              type="file"
              accept="image/jpeg,image/png,image/gif"
              disabled={busy}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) change(file)
                event.target.value = ''
              }}
            />
          </label>
          <p className="muted">PNG, JPEG или GIF до 5 МБ</p>
        </div>
        {user.photo && (
          <button disabled={busy} onClick={() => change(null)}>
            Удалить фото
          </button>
        )}
      </div>
      {error && <small role="alert">{error}</small>}
    </div>
  )
}
