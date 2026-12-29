import type { AppThunk } from '../store/hooks'
export class ApiError extends Error {
  constructor(
    public status: number,
    public fields: Record<string, string> = {},
  ) {
    super('Ошибка запроса')
  }
}
let token = ''
let renewal: Promise<void> | undefined
export function setToken(value: string) {
  token = value
}

async function request<T>(
  path: string,
  method: string,
  body?: unknown,
  bearer?: string,
): Promise<T> {
  const headers = new Headers()
  if (bearer) headers.set('Authorization', 'Bearer ' + bearer)
  const form = body instanceof FormData
  if (body && !form) headers.set('Content-Type', 'application/json')
  let res: Response
  try {
    res = await fetch('/api/v1/' + path, {
      method,
      headers,
      body: form ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(path.endsWith('/generate') ? 65000 : 20000),
    })
  } catch {
    throw new ApiError(0)
  }
  if (res.status === 204) return undefined as T
  if (res.ok && path.startsWith('files/') && method === 'GET') return (await res.blob()) as T
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (path === 'auth/refresh' && res.status === 401) setToken('')
    throw new ApiError(res.status, data?.errors ?? {})
  }
  if (!data) throw new ApiError(502)
  return data
}

const post = <T = void>(path: string, body?: unknown) => request<T>('auth/' + path, 'POST', body)
function refresh() {
  renewal ??= post<{ token: string }>('refresh')
    .then((data) => setToken(data.token))
    .finally(() => {
      renewal = undefined
    })
  return renewal
}
async function hasSession() {
  if (token) return true
  const result = await post<{ available: boolean }>('session')
  return result.available
}
async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (!token) {
    try {
      await refresh()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401)
        window.dispatchEvent(new Event('session-ended'))
      throw e
    }
  }
  if (token.startsWith('max_')) {
    try {
      return await request<T>(path, method, body, token)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401)
        window.dispatchEvent(new Event('max-expired'))
      throw error
    }
  }
  const current = token
  try {
    return await request<T>(path, method, body, current)
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401) throw e
    try {
      if (token === current) await refresh()
      return await request<T>(path, method, body, token)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setToken('')
        window.dispatchEvent(new Event('session-ended'))
      }
      throw error
    }
  }
}

export const launchMax =
  (connection: string, data: string): AppThunk<Promise<void>> =>
  () =>
    request<{ session: string }>('max/mini', 'POST', { connection, data }).then((result) =>
      setToken(result.session),
    )

// Only dispatch these commands. Transport retries and token rotation stay private.
export const requestApi =
  <T = void>(
    path: string,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE' = 'GET',
    body?: unknown,
  ): AppThunk<Promise<T>> =>
  () =>
    api<T>(path, method, body)
export const authRequest =
  <T = void>(path: string, body?: unknown): AppThunk<Promise<T>> =>
  () =>
    post<T>(path, body)
export const checkSession = (): AppThunk<Promise<boolean>> => hasSession
