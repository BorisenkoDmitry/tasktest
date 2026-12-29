import { useEffect, useState } from 'react'
import { launchMax } from '../../shared/api/client'
import { useAppDispatch } from '../../shared/store/hooks'
export function useLaunch(connection: string) {
  const dispatch = useAppDispatch()
  const [state, change] = useState<'pending' | 'ready' | 'error'>('pending')
  useEffect(() => {
    const expired = () => change('error')
    window.addEventListener('max-expired', expired)
    const params = new URLSearchParams(location.hash.slice(1))
    const data = params.getAll('WebAppData')
    history.replaceState(null, '', location.pathname)
    if (data.length !== 1) {
      change('error')
      return () => window.removeEventListener('max-expired', expired)
    }
    dispatch(launchMax(connection, data[0])).then(
      () => change('ready'),
      () => change('error'),
    )
    return () => window.removeEventListener('max-expired', expired)
  }, [connection, dispatch])
  return state
}
