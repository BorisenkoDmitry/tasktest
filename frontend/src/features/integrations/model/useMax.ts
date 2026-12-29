import { useEffect, useState } from 'react'
import { server, useCommand } from '../../../shared/api/store'
import { requestApi } from '../../../shared/api/client'
import { message } from '../../../shared/api/errors'

type Bot = {
  id: string
  username: string
  health: 'paused' | 'pending' | 'online' | 'revoked' | 'error'
  linked: boolean
  zone: string
}
const maxApi = server.injectEndpoints({
  endpoints: (b) => ({
    max: b.query<{ bot: Bot | null; mini: string | null }, void>({
      query: () => requestApi('max'),
      providesTags: ['Bot'],
    }),
  }),
})
export function useMax() {
  const query = maxApi.useMaxQuery(undefined, {
    pollingInterval: 10000,
    refetchOnMountOrArgChange: true,
  })
  const [run, state] = useCommand()
  const [code, setCode] = useState('')
  const showCode = !!query.currentData?.bot && !query.currentData.bot.linked
  useEffect(() => {
    if (!code || !showCode) return
    const timer = setTimeout(() => setCode(''), 600000)
    return () => clearTimeout(timer)
  }, [code, showCode])
  function connect(token: string) {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    return run((dispatch) =>
      dispatch(requestApi('max', 'POST', { token, zone })).then(() => {
        dispatch(server.util.invalidateTags(['Bot']))
      }),
    )
  }
  function issue() {
    setCode('')
    return run((dispatch) =>
      dispatch(requestApi<{ code: string }>('max/code', 'POST')).then((r) => setCode(r.code)),
    )
  }
  function disconnect() {
    return run((dispatch) =>
      dispatch(requestApi('max', 'DELETE')).then(() => {
        setCode('')
        dispatch(server.util.invalidateTags(['Bot']))
      }),
    )
  }
  return {
    bot: query.currentData?.bot,
    mini: query.data?.mini,
    query,
    connect,
    issue,
    code,
    disconnect,
    busy: state.isLoading,
    error: state.isError ? message(state.error) : '',
  }
}
