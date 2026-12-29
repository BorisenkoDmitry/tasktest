import { authRequest, setToken } from '../../../shared/api/client'
import { setProfile, type User } from '../../../entities/user'
import type { AppThunk } from '../../../shared/store/hooks'
import type { Inputs, Mode } from './useAuth'

type Session = { token: string; user: User }

export function submitAuth(mode: Mode, values: Inputs, hash: string | null): AppThunk<Promise<void>> {
  return async dispatch => {
    const notify = () => { window.dispatchEvent(new Event('account-changed')) }
    switch (mode) {
      case 'login':
      case 'register': {
        const session = mode === 'login'
          ? await dispatch(authRequest<Session>('email/login', values))
          : await dispatch(authRequest<Session | void>('email/register', values))
        // In confirmation mode the server returns 204 and the registration notice stays visible.
        if (!session) return
        setToken(session.token)
        dispatch(setProfile(session.user))
        notify()
        return
      }
      case 'forgot':
        return dispatch(authRequest('forgot/password', values))
      case 'reset':
        return dispatch(authRequest('reset/password', { hash, password: values.password })).then(notify)
      case 'confirm':
        return dispatch(authRequest('email/confirm', { hash }))
    }
  }
}
