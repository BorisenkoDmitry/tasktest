import { BookOpenText, FileText, LoaderCircle, Save, Sparkles, Trash2 } from 'lucide-react'
import { example, type Editor } from '../model/useEditor'

export function Transcript({ editor: e }: { editor: Editor }) {
  return (
    <form
      className="panel transcript"
      onSubmit={(event) => {
        event.preventDefault()
        e.submit(true)
      }}
    >
      <header className="panel-head">
        <h2>
          <FileText />
          Текст встречи
        </h2>
        {!e.text ? (
          <button
            type="button"
            className="gold action"
            disabled={e.busy}
            onClick={() => e.change(example)}
          >
            <BookOpenText />
            Вставить пример
          </button>
        ) : (
          <button type="button" className="action" disabled={e.busy} onClick={() => e.change('')}>
            <Trash2 />
            Очистить
          </button>
        )}
      </header>
      <input
        className="meeting-title"
        aria-label="Название встречи"
        maxLength={150}
        disabled={e.busy}
        value={e.title}
        placeholder="Название встречи (необязательно)"
        onChange={(event) => e.setTitle(event.target.value)}
      />
      <label className="calendar-field">
        Дата встречи
        <input
          aria-label="Дата встречи"
          type="date"
          required
          min="1000-01-01"
          max="9999-12-31"
          disabled={e.busy}
          value={e.meetingDate}
          onChange={(event) => e.selectDate(event.target.value)}
        />
        <span>От этой даты считаем сроки</span>
      </label>
      <textarea
        aria-label="Текст встречи"
        maxLength={50000}
        disabled={e.busy}
        placeholder="Вставьте сюда текст встречи…"
        value={e.text}
        onChange={(event) => e.change(event.target.value)}
      />
      <div className="bottom">
        <span>{e.text.length.toLocaleString('ru-RU')} / 50 000</span>
        <button
          className="action"
          type="button"
          disabled={e.busy || (!e.dirty && !!e.saved)}
          onClick={() => e.submit(false)}
        >
          <Save />
          {e.saved && !e.dirty ? 'Сохранено' : 'Сохранить'}
        </button>
      </div>
      {e.error && <small role="alert">{e.error}</small>}
      {e.notice && (
        <span className="success" role="status">
          {e.notice}
        </span>
      )}
      <button className="primary" aria-disabled={e.busy || !e.text.trim()} disabled={e.busy}>
        {e.busy ? (
          <>
            <LoaderCircle className="spin" />
            {e.phase}
          </>
        ) : (
          <>
            <Sparkles />
            {e.result
              ? 'Обновить итоги'
              : e.error && e.saved
                ? 'Повторить запрос'
                : 'Подвести итоги'}
          </>
        )}
      </button>
    </form>
  )
}
