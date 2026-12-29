import { requestApi } from '../../../shared/api/client'
import type { Meeting } from '../../../entities/meeting'
import type { AppThunk } from '../../../shared/store/hooks'

interface SaveInput {
  title: string
  transcript: string
  meetingDate: string
  saved?: Meeting
  dirty: boolean
  generate: boolean
}

export function saveMeeting(
  input: SaveInput,
  onSaved: (meeting: Meeting) => void,
  onPhase: (text: string) => void,
): AppThunk<Promise<Meeting>> {
  return (dispatch) => {
    const { saved, dirty, transcript, meetingDate, generate } = input
    const body = { transcript, title: input.title.trim(), meetingDate }
    function persist(): Promise<Meeting> {
      if (saved && !dirty) return Promise.resolve(saved)
      onPhase('Сохраняем встречу…')
      const write = saved
        ? dispatch(
            requestApi<Meeting>('meetings/' + saved.id, 'PATCH', {
              ...body,
              revision: saved.revision,
            }),
          )
        : dispatch(
            requestApi<Pick<Meeting, 'id' | 'title' | 'revision' | 'meetingDate'>>(
              'meetings',
              'POST',
              body,
            ),
          ).then((record) => ({ ...record, transcript, meetingDate, result: null }))
      return write.then((record) => {
        onSaved(record)
        return record
      })
    }
    return persist().then((record) => {
      if (!generate) return record
      onPhase('Подводим итоги…')
      return dispatch(
        requestApi<Meeting>('meetings/' + record.id + '/generate', 'POST', {
          revision: record.revision,
        }),
      ).then((ready) => {
        onSaved(ready)
        return ready
      })
    })
  }
}
