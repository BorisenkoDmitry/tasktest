import { calendarToday, dateFromHeader } from '../../../entities/meeting/deadline'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAppDispatch } from '../../../shared/store/hooks'
import { useCommand } from '../../../shared/api/store'
import { saveMeeting } from './saveMeeting'

import { putMeeting, refreshRows, type Meeting } from '../../../entities/meeting'
import { message } from '../../../shared/api/errors'

export const example =
  'Ирина: Давайте обсудим запуск. Когда сможем показать первую версию клиентам?\n\nАня: Я подготовлю макет главной страницы.\n\nБорис: А я проверю форму регистрации и отправку писем.\n\nИрина: Отлично, договорились выпустить первую версию в пятницу.'

export function useEditor(initial?: Meeting) {
  const [edited, setSaved] = useState<Meeting>()
  // Edits to tasks refresh the query without changing the transcript revision.
  const saved = edited && (!initial || edited.revision > initial.revision) ? edited : initial
  const [text, setText] = useState(initial?.transcript ?? '')
  const [today] = useState(() => calendarToday())
  const [selectedDate, selectDate] = useState(initial?.meetingDate)
  const meetingDate = selectedDate ?? dateFromHeader(text) ?? today
  const [title, setTitle] = useState(initial?.title ?? '')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [phase, setPhase] = useState('')
  const dispatch = useAppDispatch()
  const [run, save] = useCommand()
  const go = useNavigate()
  const dirty =
    !saved ||
    saved.transcript !== text ||
    saved.title !== title ||
    (saved.meetingDate ?? today) !== meetingDate
  const store = (meeting: Meeting) => {
    setSaved(meeting)
    setTitle(meeting.title)
    selectDate(meeting.meetingDate ?? meetingDate)
    dispatch(putMeeting(meeting))
    dispatch(refreshRows())
  }
  function submit(generate: boolean) {
    if (save.isLoading) return
    setNotice('')
    setError('')
    if (!meetingDate) {
      setError('Выберите дату встречи.')
      return
    }
    if (!text.trim()) {
      setError('Введите текст встречи.')
      return
    }
    if (text.length > 50000) {
      setError('Сократите текст до 50 000 символов.')
      return
    }
    run((dispatch) =>
      dispatch(
        saveMeeting(
          { saved, dirty, title, transcript: text, meetingDate, generate },
          store,
          setPhase,
        ),
      ).then((record) => {
        setNotice(generate ? 'Итоги сохранены в этой встрече.' : 'Встреча сохранена.')
        if (!initial) go('/meetings/' + record.id, { replace: true })
      }),
    ).then((response) => {
      if (response.error) setError(message(response.error))
      setPhase('')
    })
  }
  function change(value: string) {
    setText(value)
    setError('')
    setNotice('')
  }
  return {
    title,
    meetingDate,
    selectDate,
    setTitle,
    text,
    change,
    submit,
    phase,
    busy: save.isLoading,
    error,
    notice,
    saved,
    dirty,
    result: dirty ? null : (saved?.result ?? null),
  }
}
export type Editor = ReturnType<typeof useEditor>
