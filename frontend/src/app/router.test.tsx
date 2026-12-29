import { Provider } from 'react-redux'
import { createAppStore } from './store'
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

import { setToken } from '../shared/api/client'
import { Router } from './router'

const network = vi.fn()
const response = (body: unknown, status = 200) => Response.json(body, { status })
const guest = () => network.mockResolvedValueOnce(response({ available: false }))
function open(path: string) {
  const store = createAppStore()
  render(
    <MemoryRouter initialEntries={[path]}>
      <Provider store={store}>
        <Router />
      </Provider>
    </MemoryRouter>,
  )
}
beforeEach(() => {
  if (typeof HTMLDialogElement.prototype.showModal !== 'function')
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      value: function (this: HTMLDialogElement) {
        this.open = true
      },
      configurable: true,
    })
  setToken('')
  vi.stubGlobal('fetch', network)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  network.mockReset()
})
describe('Старт приложения', () => {
  it('У гостя один успешный запрос, затем вход', async () => {
    guest()
    open('/')
    await screen.findByRole('heading', { name: 'Вход в аккаунт' }, { timeout: 5000 })
    expect(network).toHaveBeenCalledTimes(1)
    expect(network.mock.calls[0][0]).toBe('/api/v1/auth/session')
  })
  it('Проверяет профиль на сервере до показа защищённой страницы', async () => {
    network
      .mockResolvedValueOnce(response({ available: true }))
      .mockResolvedValueOnce(response({ token: 'test' }))
      .mockResolvedValueOnce(
        response({
          id: 9,
          email: 'user@example.org',
          firstName: 'Анна',
          lastName: 'Юдина',
          role: { id: 2 },
          status: { id: 1 },
        }),
      )
    open('/auth/login')
    expect(screen.queryByLabelText('Пароль')).toBeNull()
    await screen.findByText('user@example.org')
    expect(network.mock.calls[2][1].headers.get('Authorization')).toBe('Bearer test')
  })
  it('Сбой соединения допускает повторную проверку', async () => {
    network.mockRejectedValueOnce(new Error('offline'))
    open('/')
    guest()
    fireEvent.click(await screen.findByText('Повторить'))
    await screen.findByLabelText('Пароль')
  })
  it('Регистрация с пустыми полями не отправляется', async () => {
    guest()
    open('/auth/register')
    fireEvent.click(await screen.findByRole('button', { name: 'Зарегистрироваться' }))
    await screen.findAllByRole('alert')
    expect(network).toHaveBeenCalledTimes(1)
  })
  async function registerWith(reply: Response) {
    guest()
    network.mockResolvedValueOnce(reply)
    open('/auth/register')
    const values = {
      Имя: 'Анна',
      Фамилия: 'Юдина',
      'Электронная почта': 'user@example.org',
      Пароль: 'password-test',
    }
    await screen.findByLabelText('Имя')
    for (const [label, value] of Object.entries(values))
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
    fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }))
    await waitFor(() => expect(network.mock.calls[1]?.[0]).toBe('/api/v1/auth/email/register'))
  }
  it('Сразу открывает рабочее пространство с сессией регистрации', async () => {
    await registerWith(response({
      token: 'test',
      user: {
        id: 8, email: 'user@example.org', firstName: 'Анна', lastName: 'Юдина',
        role: { id: 2 }, status: { id: 1 },
      },
    }))
    await screen.findByText('user@example.org')
    expect(screen.queryByText('Проверьте почту')).toBeNull()
    expect(network.mock.calls.some(([url]) => url.endsWith('/email/login'))).toBe(false)
    network.mockResolvedValueOnce(response({ bot: null, mini: false }))
    fireEvent.click(screen.getByRole('link', { name: 'Интеграции' }))
    await screen.findByLabelText('Токен бота')
    expect(network.mock.calls.some(([, options]) =>
      options?.headers?.get('Authorization') === 'Bearer test')).toBe(true)
  })
  it('Показывает письмо только при ответе 204 без сессии', async () => {
    await registerWith(new Response(null, { status: 204 }))
    await screen.findByText('Проверьте почту')
    expect(network).toHaveBeenCalledTimes(2)
  })
  it('Объясняет повторную регистрацию и оставляет введённую почту', async () => {
    await registerWith(response({ errors: { email: 'emailAlreadyExists' } }, 422))
    await screen.findByText(/Этот адрес уже зарегистрирован/)
    expect((screen.getByLabelText('Электронная почта') as HTMLInputElement).value).toBe('user@example.org')
    expect(screen.queryByText('Проверьте почту')).toBeNull()
  })
  it('Показывает ошибку входа и сохраняет почту', async () => {
    guest()
    network.mockResolvedValueOnce(response({ errors: { email: 'incorrectEmailOrPassword' } }, 422))
    open('/auth/login')
    const email = await screen.findByLabelText('Электронная почта')
    fireEvent.change(email, { target: { value: 'user@example.org' } })
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'wrong-pass' } })
    fireEvent.click(screen.getByRole('button', { name: 'Войти' }))
    await screen.findByText('Неверная почта или пароль.')
    expect((email as HTMLInputElement).value).toBe('user@example.org')
  })
})

function member(path = '/') {
  setToken('test')
  network.mockResolvedValueOnce(
    response({
      id: 9,
      email: 'user@example.org',
      firstName: 'Анна',
      lastName: 'Юдина',
      role: { id: 2 },
      status: { id: 1 },
    }),
  )
  open(path)
}
describe('Рабочее пространство', () => {
  it('Открывает интеграции и очищает поле токена после ошибки', async () => {
    member('/integrations')
    network
      .mockResolvedValueOnce(response({ bot: null, mini: false }))
      .mockResolvedValueOnce(response({ errors: { max: 'invalidBot' } }, 400))
    const input = (await screen.findByLabelText('Токен бота')) as HTMLInputElement
    expect(screen.getAllByText('В разработке')).toHaveLength(7)
    expect(screen.queryByRole('link', { name: 'История' })).toBeNull()
    fireEvent.change(input, { target: { value: 'fake-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Подключить MAX' }))
    await screen.findByRole('alert')
    expect(input.value).toBe('')
    expect(document.body.textContent).not.toContain('fake-token')
  })
  it('Переключается на доску и меняет статус с клавиатуры', async () => {
    member('/meetings?tab=tasks')
    const row = {
      id: 't1',
      resultId: 'v1',
      title: 'Релиз',
      meetingId: 'm1',
      text: 'Отправить макет',
      status: 'todo',
      done: false,
      deadline: 'завтра',
      deadlineRange: {
        startDate: '2026-09-15',
        endDate: '2026-09-15',
        startTime: null,
        endTime: null,
        approximate: false,
      },
    }
    network
      .mockResolvedValueOnce(response([row]))
      .mockResolvedValueOnce(response({ id: 't1', status: 'doing' }))
      .mockResolvedValueOnce(response([{ ...row, status: 'doing' }]))
    await screen.findByRole('table', { name: 'Все задачи' })
    expect(screen.getByText('15.09.2026')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Канбан' }))
    fireEvent.change(screen.getByLabelText('Статус: Отправить макет'), {
      target: { value: 'doing' },
    })
    await waitFor(() =>
      expect((screen.getByLabelText('Статус: Отправить макет') as HTMLSelectElement).value).toBe(
        'doing',
      ),
    )
    expect(network.mock.calls[2][0]).toBe('/api/v1/tasks/t1/state')
  })
})
it('В карточке сохраняется интервал, отправленный комментарий и имя автора', async () => {
  member('/meetings?tab=tasks')
  const row = {
    id: 't2',
    resultId: 'v1',
    title: 'Проект',
    meetingId: 'm2',
    text: 'Отправить макет',
    status: 'todo',
    done: false,
    assignee: null,
    deadline: null,
  }
  network.mockResolvedValueOnce(response([row])).mockResolvedValueOnce(response([]))
  network
    .mockResolvedValueOnce(response({ id: 'c1' }, 201))
    .mockResolvedValueOnce(
      response([
        { id: 'c1', body: 'Есть правки', author: 'Катя', createdAt: '2026-09-11T09:00:00Z' },
      ]),
    )
  network.mockResolvedValueOnce(response(row)).mockResolvedValueOnce(response([row]))
  fireEvent.click(await screen.findByRole('button', { name: row.text }))
  const input = await screen.findByLabelText('Комментарий')
  fireEvent.change(input, { target: { value: 'Есть правки' } })
  fireEvent.click(screen.getByText('Отправить'))
  await screen.findByText('Есть правки')
  expect(screen.getByText('Катя')).toBeTruthy()
  fireEvent.click(screen.getByText('Выбрать дату и время'))
  fireEvent.change(screen.getByLabelText('Дата начала'), { target: { value: '2026-09-15' } })
  fireEvent.change(screen.getByLabelText('Дата окончания'), { target: { value: '2026-09-16' } })
  fireEvent.change(screen.getByLabelText('Время'), { target: { value: '16:30' } })
  fireEvent.click(screen.getByText('Сохранить'))
  await waitFor(() => expect(network.mock.calls[5]?.[0]).toBe('/api/v1/tasks/t2'))
  expect(JSON.parse(network.mock.calls[5][1].body).deadline).toBe('2026-09-15 – 2026-09-16 в 16:30')
})
describe('Встречи', () => {
  it('Пустой текст не уходит на сервер', async () => {
    member()
    const text = await screen.findByRole('textbox', { name: 'Текст встречи' })
    fireEvent.change(text, { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Подвести итоги' }))
    await screen.findByText('Введите текст встречи.')
    expect(network).toHaveBeenCalledTimes(1)
  })
  it('Показывает ожидание, сохраняет текст при сбое и повторяет запрос без второго черновика', async () => {
    member()
    let finish!: (r: Response) => void
    const pending = new Promise<Response>((resolve) => {
      finish = resolve
    })
    const saved = { title: 'Планёрка', revision: 1, id: 'abc' }
    const transcript = 'Презентация в пятницу'
    network.mockResolvedValueOnce(response(saved, 201)).mockReturnValueOnce(pending)
    const area = await screen.findByRole('textbox', { name: 'Текст встречи' })
    fireEvent.change(area, { target: { value: transcript } })
    fireEvent.click(screen.getByRole('button', { name: 'Подвести итоги' }))
    await screen.findByText('Подводим итоги…')
    expect((area as HTMLTextAreaElement).disabled).toBe(true)
    finish(response({ errors: { analysis: 'missingKey' } }, 503))
    await screen.findByText(/Расшифровка сохранена/)
    expect((area as HTMLTextAreaElement).value).toBe(transcript)
    const result = {
      id: 'result-id',
      generatedAt: '2026-10-10T10:00:00Z',
      summary: 'Презентацию назначили на пятницу.',
      tasks: [],
    }
    const ready = {
      ...saved,
      meetingDate: (screen.getByLabelText('Дата встречи') as HTMLInputElement).value,
      transcript,
      result,
      revision: 2,
    }
    network.mockResolvedValueOnce(response(ready)).mockResolvedValueOnce(response(ready))
    fireEvent.click(screen.getByRole('button', { name: 'Повторить запрос' }))
    await screen.findByText(result.summary)
    await screen.findByText('На встрече задачи не обсуждали.')
    expect(network.mock.calls.filter(([url]) => url === '/api/v1/meetings')).toHaveLength(1)
    expect(network.mock.calls.filter(([url]) => url.endsWith('/generate'))).toHaveLength(2)
  })
  it('История показывает дату и версию с задачами без повторной обработки', async () => {
    member('/meetings/m1')
    const result = {
      id: 'v1',
      generatedAt: '2026-08-03T11:00:00Z',
      summary: 'Выпуск в пятницу.',
      tasks: [{ id: 'a', text: 'Проверить форму', assignee: 'Борис', deadline: null, done: false }],
    }
    const version = { id: 'm1', title: 'Релиз', transcript: 'Борис проверит форму.', result }
    network
      .mockResolvedValueOnce(
        response({
          ...version,
          revision: 2,
          result: null,
          meetingDate: '2026-08-03',
          versions: [{ id: result.id, generatedAt: result.generatedAt }],
        }),
      )
      .mockResolvedValueOnce(response(version))
    fireEvent.click(await screen.findByText(/История обработки/))
    fireEvent.click(await screen.findByRole('link', { name: /2026/ }))
    await screen.findByText('Проверить форму')
    expect(screen.getByText('Борис')).toBeTruthy()
    expect(screen.getByText('—')).toBeTruthy()
    expect(screen.getByText(/Обработано.*2026/)).toBeTruthy()
    expect(network.mock.calls.map(([url]) => url)).toEqual([
      '/api/v1/auth/me',
      '/api/v1/meetings/m1',
      '/api/v1/meetings/history/v1',
    ])
  })
})

describe('Маршруты настроек', () => {
  it('Участник видит профиль и свою почту', async () => {
    member('/profile')
    await screen.findByLabelText('Текущий пароль', {}, { timeout: 3000 })
    expect((screen.getByLabelText('Имя') as HTMLInputElement).value).toBe('Анна')
    expect(screen.queryByRole('link', { name: 'Пользователи' })).toBeNull()
  })
  it('Переходит со страницы встречи к списку и находит свой черновик', async () => {
    member()
    network.mockResolvedValueOnce(
      response([
        {
          id: 'first',
          title: 'Демо проекта',
          summary: null,
          total: 0,
          updatedAt: '2026-03-15T11:00:00Z',
        },
        {
          id: 'second',
          title: 'Другая встреча',
          summary: null,
          total: 0,
          updatedAt: '2026-03-13T11:00:00Z',
        },
      ]),
    )
    fireEvent.click(await screen.findByRole('link', { name: 'Встречи' }))
    await screen.findByText('Другая встреча')
    fireEvent.change(screen.getByLabelText('Поиск'), { target: { value: 'демо' } })
    expect(screen.queryByText('Другая встреча')).toBeNull()
    expect(screen.getByRole('link', { name: 'Демо проекта' }).getAttribute('href')).toBe(
      '/meetings/first',
    )
    expect(network.mock.calls.length).toBe(2)
  })
})

it('Изменение статуса задачи обновляет открытую встречу после ответа сервера', async () => {
  member('/meetings/m1')
  const task = { id: 'a', text: 'Проверить форму', assignee: null, deadline: null, done: false }
  const result = {
    id: 'v1',
    generatedAt: '2026-03-01T10:00:00Z',
    summary: 'Договорились о проверке.',
    tasks: [task],
  }
  const meeting = {
    id: 'm1',
    meetingDate: '2026-03-01',
    revision: 2,
    title: 'Демо',
    transcript: 'Проверьте форму',
    result,
  }
  network
    .mockResolvedValueOnce(response(meeting))
    .mockResolvedValueOnce(response({ id: 'a', done: true }))
    .mockResolvedValueOnce(
      response({ ...meeting, result: { ...result, tasks: [{ ...task, done: true }] } }),
    )
  const checkbox = await screen.findByRole('checkbox', { name: 'Выполнено: Проверить форму' })
  fireEvent.click(checkbox)
  await screen.findByText('Проверить форму', { selector: '.done' })
  expect(
    (screen.getByRole('checkbox', { name: 'Выполнено: Проверить форму' }) as HTMLInputElement)
      .checked,
  ).toBe(true)
  expect(network.mock.calls[2][1].method).toBe('PATCH')
})
