import { NotebookText, CheckSquare, LoaderCircle } from 'lucide-react'
import art from '../../shared/ui/minutes.png'
import { type Result } from '../../entities/meeting'
import { Tasks } from '../../features/tasks'
import { CopyResult } from './ui/CopyResult'

export function Summary({
  result,
  busy = false,
  readOnly = false,
}: {
  result: Result | null
  busy?: boolean
  readOnly?: boolean
}) {
  return (
    <section className="panel results" aria-busy={busy}>
      <div className="summary">
        <header className="panel-head">
          <h2>
            <NotebookText />
            Резюме встречи
          </h2>
          {result && !busy && <CopyResult result={result} />}
        </header>
        {busy ? (
          <div className="art" role="status">
            <LoaderCircle className="spin" size={40} />
            Готовим резюме и задачи…
          </div>
        ) : result ? (
          <p className="prose">{result.summary}</p>
        ) : (
          <div className="art">
            <img src={art} alt="" />
            <p>Здесь появится краткое резюме встречи</p>
          </div>
        )}
      </div>
      {result && !busy ? (
        <Tasks key={result.id} result={result} readOnly={readOnly} />
      ) : (
        <section className="tasks empty-tasks">
          <h2>
            <CheckSquare />
            Задачи
          </h2>
          <div className="skeleton" aria-hidden="true">
            <i />
            <i />
          </div>
          <p className="muted">Здесь появятся задачи и ответственные</p>
        </section>
      )}
    </section>
  )
}
