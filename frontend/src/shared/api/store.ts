import { createApi } from '@reduxjs/toolkit/query/react'
import { ApiError } from './client'
import type { AppThunk } from '../store/hooks'

// Pass a thunk by closure so passwords, files and transcripts aren't serialized as action payloads.
export type Command<T> = AppThunk<Promise<T>>
export type RequestError = { status: number; fields: Record<string, string>; detail?: string }
export function failure(e: unknown): RequestError {
  if (e instanceof ApiError) return { status: e.status, fields: e.fields }
  return { status: -1, fields: {}, detail: e instanceof Error ? e.message : undefined }
}
export const server = createApi({
  reducerPath: 'server',
  tagTypes: ['Rows', 'Result', 'Users', 'Tasks', 'Comments', 'Bot'],
  baseQuery: (run: Command<unknown>, context) => {
    return Promise.resolve()
      .then(() => context.dispatch(run))
      .then((data) => ({ data }))
      .catch((e) => ({ error: failure(e) }))
  },
  endpoints: (build) => ({
    command: build.mutation<void, Command<void>>({ query: (run) => run }),
  }),
})
export const useCommand = server.useCommandMutation
