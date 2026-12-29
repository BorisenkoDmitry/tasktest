import { calendarDate } from '../../entities/meeting/deadline'
import { useParams, Link } from 'react-router'
import { FileText, ArrowLeft } from 'lucide-react'
import { useMeeting, type Meeting, type Version, localDate } from '../../entities/meeting'
import { Transcript, useEditor } from '../../features/meeting'
import { Summary } from '../../widgets/summary'
import { message } from '../../shared/api/errors'
import { PageHeading } from '../../shared/ui/PageHeading'

function Editor({ initial }: { initial?: Meeting }) {
  const editor = useEditor(initial)
  return (
    <>
      <PageHeading
        title={editor.saved?.title ?? 'Новая встреча'}
        subtitle={
          initial
            ? 'Измените расшифровку или обновите итоги встречи.'
            : 'Вставьте расшифровку, чтобы получить резюме и задачи.'
        }
        create={!!editor.saved}
      />
      {editor.saved?.versions?.length ? (
        <details className="versions">
          <summary>История обработки · {editor.saved.versions.length}</summary>
          {editor.saved.versions.map((v) => (
            <Link key={v.id} to={'/history/' + v.id}>
              {localDate(v.generatedAt)}
            </Link>
          ))}
        </details>
      ) : null}
      <div className="split">
        <Transcript editor={editor} />
        <Summary result={editor.result} busy={editor.busy} />
      </div>
    </>
  )
}
function Snapshot({ version: v }: { version: Version }) {
  return (
    <>
      <Link to={'/meetings/' + v.id} className="action back">
        <ArrowLeft />К встрече
      </Link>
      <PageHeading
        title={v.title}
        subtitle={
          (v.meetingDate ? 'Встреча ' + calendarDate(v.meetingDate) + ' · ' : '') +
          'Обработано ' +
          localDate(v.result.generatedAt)
        }
        create
      />
      <div className="split">
        <article className="panel transcript">
          <header className="panel-head">
            <h2>
              <FileText />
              Текст встречи
            </h2>
          </header>
          <p className="prose original">{v.transcript}</p>
          <Link to={'/meetings/' + v.id} className="action gold">
            Открыть текущую встречу
          </Link>
        </article>
        <Summary result={v.result} readOnly />
      </div>
    </>
  )
}
export function MeetingPage({ history = false }: { history?: boolean }) {
  const { id } = useParams()
  const query = useMeeting(id ?? '', history)
  if (!id) return <Editor key="new" />
  if (query.isLoading || (!query.isError && !query.data))
    return <p role="status">Открываем встречу…</p>
  if (query.isError)
    return (
      <div role="alert">
        {message(query.error)} <Link to="/meetings">К списку встреч</Link>
      </div>
    )
  const data = query.data
  if (!data) return null
  return 'revision' in data ? <Editor key={data.id} initial={data} /> : <Snapshot version={data} />
}
