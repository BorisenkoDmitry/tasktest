import type { RequestError } from './store'
export function isFailure(value: unknown): value is RequestError {
  return !!value && typeof value === 'object' && 'status' in value && 'fields' in value
}
const messages: Record<string, string> = {
  invalidBot: 'MAX отклонил токен. Проверьте его в кабинете бота.',
  unavailableBot: 'MAX сейчас недоступен. Повторите попытку.',
  botBusy: 'Этот бот уже подключён. Сначала отключите прежнее подключение.',
  missingKey:
    'Расшифровка сохранена. Для обработки нужен ключ AI Tunnel. После подключения повторите запрос.',
  invalidResult: 'Не удалось разобрать ответ модели. Текст сохранён. Повторите запрос.',
  provider: 'Сервис обработки сейчас недоступен. Текст сохранён. Попробуйте ещё раз.',
  rateLimit: 'Сервис занят. Повторите запрос чуть позже.',
  timeout: 'Превышено время ожидания. Текст сохранён. Попробуйте ещё раз.',
  stale: 'Встреча изменена в другом окне. Скопируйте свои правки и откройте встречу заново.',

  notFound: 'Неверная почта или пароль.',
  incorrectPassword: 'Неверная почта или пароль.',
  emailAlreadyExists: 'Этот адрес уже зарегистрирован. Войдите или восстановите пароль.',
  emailExists: 'Этот адрес уже занят.',
  emailNotVerified: 'Подтвердите почту по ссылке из письма.',
  blocked: 'Доступ приостановлен. Обратитесь к администратору.',
  incorrectEmailOrPassword: 'Неверная почта или пароль.',
  incorrectOldPassword: 'Проверьте текущий пароль.',
  missingOldPassword: 'Введите текущий пароль.',
  invalidHash: 'Ссылка недействительна или устарела.',
  cantUploadFileType: 'Выберите изображение PNG, JPEG или GIF.',
  imageNotExists: 'Загрузите фотографию ещё раз.',
}
export function message(e: unknown) {
  if (!isFailure(e)) return 'Что-то пошло не так. Повторите попытку.'
  if (e.detail) return e.detail
  const known = Object.values(e.fields).find((k) => messages[k])
  if (known) return messages[known]
  switch (e.status) {
    case 0:
      return 'Сервер не отвечает. Проверьте соединение и повторите попытку.'
    case 401:
      return 'Сессия истекла. Войдите снова.'
    case 403:
      return 'Недостаточно прав для этого действия.'
    case 404:
      return 'Ссылка устарела или уже использована.'
    case 413:
      return 'Размер файла превышает 5 МБ.'
    case 422:
    case 400:
      return 'Проверьте введённые данные.'
    case 409:
      return 'Встреча уже изменена. Скопируйте текст и откройте её заново.'
    case 429:
      return 'Слишком много попыток. Попробуйте чуть позже.'
    default:
      return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
  }
}
