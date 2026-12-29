import { localDate } from '../../../entities/meeting'
import { useThread } from '../model/board'
export function TaskThread({ id }: { id: string }) {
  const { query, state, draft, setDraft, submit } = useThread(id)
  return (
    <section className="thread">
      <h2>Комментарии</h2>
      {query.isLoading ? (
        <p>Загружаем…</p>
      ) : query.isError ? (
        <p role="alert">Не удалось загрузить комментарии.</p>
      ) : (
        <div role="log">
          {query.data?.length ? (
            query.data.map((c) => (
              <article key={c.id}>
                <b>{c.author}</b> <time>{localDate(c.createdAt)}</time>
                <p>{c.body}</p>
              </article>
            ))
          ) : (
            <p className="muted">Комментариев пока нет.</p>
          )}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <input
          aria-label="Комментарий"
          value={draft}
          maxLength={2000}
          disabled={state.isLoading}
          placeholder="Написать комментарий"
          onChange={(e) => setDraft(e.target.value)}
        />
        <button className="gold" disabled={!draft.trim() || state.isLoading}>
          Отправить
        </button>
      </form>
      {state.isError && <small role="alert">Комментарий не отправлен. Попробуйте ещё раз.</small>}
    </section>
  )
}
