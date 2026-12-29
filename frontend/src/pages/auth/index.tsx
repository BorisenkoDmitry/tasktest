import { AuthForm, type Mode } from '../../features/auth'
import { Brand } from '../../shared/ui/Brand'

export function AuthPage({ mode }: { mode: Mode }) {
  return (
    <main className="entry">
      <aside className="poster">
        <Brand />
        <div className="intro">
          <h2>
            От встречи
            <br />к действиям<span>.</span>
          </h2>
          <p>Превратите расшифровку разговора в краткое резюме и список задач.</p>
        </div>
        <div className="steps" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <i key={i} style={{ height: (i + 1) * 13 + '%' }} />
          ))}
        </div>
      </aside>
      <section className="paper">
        <div className="sheet">
          <AuthForm key={mode} mode={mode} />
        </div>
      </section>
    </main>
  )
}
