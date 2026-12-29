import { useMax } from '../model/useMax'

const health = {
  paused: 'Опрос отключён на сервере',
  pending: 'Ожидаем ответ бота',
  online: 'Бот на связи',
  error: 'Ошибка связи с MAX',
  revoked: 'Токен отозван',
}
export function MaxCard() {
  const m = useMax()
  const bot = m.bot
  return (
    <article className="panel max-card">
      <div className="service">
        <div className="logo max-logo">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M12 1C5 1 1 6 1 12c0 3 2 5 1 9 2 1 4 0 5 0 2 1 3 2 5 2a11 11 0 0 0 0-22Zm0 5c-5 0-7 5-5 11 1-1 2-1 3 0 5 2 9-2 8-7-1-3-3-4-6-4Z"
            />
          </svg>
        </div>
        <h2>MAX</h2>
        {bot && <span role="status">{health[bot.health]}</span>}
      </div>
      {m.query.isError ? (
        <button className="gold" onClick={() => m.query.refetch()}>
          Не удалось проверить подключение. Повторить
        </button>
      ) : m.query.isLoading ? (
        <p>Проверяем подключение…</p>
      ) : bot ? (
        <>
          {bot.username ? (
            <a
              href={'https://max.ru/' + encodeURIComponent(bot.username)}
              target="_blank"
              rel="noreferrer"
            >
              @{bot.username}
            </a>
          ) : (
            <p>Бот подключён. Откройте его по ссылке из кабинета MAX.</p>
          )}
          {bot.linked ? (
            <p>Личный чат привязан · {bot.zone}</p>
          ) : (
            <>
              <p>
                Откройте личный чат с ботом и отправьте код одним сообщением. Он действует 10 минут.
              </p>
              {m.code && <code>{m.code}</code>}
              <button className="gold" disabled={m.busy} onClick={m.issue}>
                {m.code ? 'Заменить код' : 'Получить код'}
              </button>
            </>
          )}
          {m.mini ? (
            <p>
              Адрес для настройки мини-приложения в MAX
              <br />
              <code>{m.mini}</code>
            </p>
          ) : (
            <p className="muted">
              Для запуска мини-приложения укажите публичный HTTPS-адрес в настройках сервера.
            </p>
          )}
          <button className="action" disabled={m.busy} onClick={m.disconnect}>
            Отключить MAX
          </button>
        </>
      ) : (
        <>
          <p>Отправляйте расшифровки боту и задавайте вопросы о встречах и сроках.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const input = e.currentTarget.elements.namedItem('botToken') as HTMLInputElement
              const token = input.value.trim()
              input.value = ''
              if (token) m.connect(token)
            }}
          >
            <label>
              Токен бота
              <input
                name="botToken"
                type="password"
                autoComplete="off"
                placeholder="Из кабинета MAX для бизнеса"
                required
                pattern="\S+"
                maxLength={1024}
              />
            </label>
            <button disabled={m.busy} className="primary">
              {m.busy ? 'Проверяем…' : 'Подключить MAX'}
            </button>
          </form>
        </>
      )}
      {m.error && <small role="alert">{m.error}</small>}
    </article>
  )
}
