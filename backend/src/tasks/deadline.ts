// Wall-clock values are local to the meeting. UTC is used only for calendar arithmetic.
export type DeadlineRange = {
  startDate: string | null
  endDate: string | null
  startTime: string | null
  endTime: string | null
  approximate: boolean
}

const weekdays = ['воскресень', 'понедельник', 'вторник', 'сред', 'четверг', 'пятниц', 'суббот']
const months = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
]

export function validDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d\d-\d\d$/.test(value)) return false
  const day = new Date(value)
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value
}

function shift(day: string, days: number) {
  const d = new Date(day)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function explicitDate(text: string, anchor: string) {
  const iso = text.match(/(?:^|\s)(\d{4}-\d\d-\d\d)(?!\d)/)
  if (iso) return validDay(iso[1]) ? iso[1] : null
  const numeric = text.match(/(?:^|\s)(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?(?![\d./])/)
  const words = text.match(/(?:^|\s)(\d{1,2})\s+([а-я]+)(?:\s+(\d{4}))?(?!\d)/)
  if (!numeric && !words) return
  const month = numeric ? Number(numeric[2]) : months.indexOf(words![2]) + 1
  if (!numeric && !month) return
  const parts = numeric ?? words!
  const year = parts[3] ?? anchor.slice(0, 4)
  const suffix = '-' + String(month).padStart(2, '0') + '-' + parts[1].padStart(2, '0')
  let day = year + suffix
  if (!parts[3] && day < anchor) day = String(Number(year) + 1) + suffix
  return validDay(day) ? day : null
}

function relativeDate(text: string, anchor: string) {
  if (/(?<![а-я])послезавтра(?![а-я])/.test(text)) return shift(anchor, 2)
  if (/(?<![а-я])завтра(?![а-я])/.test(text)) return shift(anchor, 1)
  if (/(?<![а-я])сегодня(?![а-я])/.test(text)) return anchor
  const after = text.match(
    /через\s+(\d+|один|два|три|четыре|пять|шесть|семь)\s+(день|дня|дней|сутки|суток|недел[юиь])(?![а-я])/,
  )
  if (after) {
    const number =
      Number(after[1]) ||
      ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь'].indexOf(after[1])
    if (number > 0 && number < 366)
      return shift(anchor, number * (after[2].startsWith('недел') ? 7 : 1))
  }
  if (/через неделю/.test(text)) return shift(anchor, 7)
  const day = text.match(
    /(?<![а-я])(понедельник[ау]?|вторник[ау]?|сред[аыуе]|четверг[ау]?|пятниц[аыуе]|суббот[аыуе]|воскресень[еяю])(?![а-я])/,
  )
  if (!day) return
  const target = weekdays.findIndex((prefix) => day[1].startsWith(prefix))
  const current = new Date(anchor).getUTCDay()
  const offset = ((target + 6) % 7) - ((current + 6) % 7)
  if (/(?<![а-я])(?:следующ[а-я]+|будущ[а-я]+|след\.?)(?![а-я])/.test(text))
    return shift(anchor, 7 + offset)
  return shift(anchor, (offset + 7) % 7)
}

const windows = [
  [/(?<![а-я])утр(?:о|ом|а|у)(?![а-я])/, '08:00', '12:00'],
  [/(?<![а-я])обед(?:у|а|ом)?(?![а-я])/, '12:00', '14:00'],
  [/(?<![а-я])днём(?![а-я])|во второй половине дня/, '14:00', '18:00'],
  [/(?<![а-я])вечер(?:а|ом|у)?(?![а-я])/, '18:00', '21:00'],
  [/(?<![а-я])ночью(?![а-я])/, '00:00', '06:00'],
] as const

function clockText(text: string) {
  // Distinguish "18.30" from a dotted calendar date like 03.10.2026.
  return text.replace(/(?<![\d.])([01]?\d|2[0-3])\.([0-5]\d)(?![\d.])/g, (match, h, m, index) => {
    const specified = /(?:^|\s)(в|к|с|после|около|где-то|примерно)\s*$/.test(text.slice(0, index))
    return specified || Number(m) > 12 || m === '00' ? h + ':' + m : match
  })
}
const hhmm = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
function times(text: string) {
  const explicit = Array.from(
    text.matchAll(/(?<![\d.])([01]?\d|2[0-3]):([0-5]\d)(?!\d)/g),
    (m) => m[1].padStart(2, '0') + ':' + m[2],
  )
  if (explicit.length >= 2)
    return { startTime: explicit[0], endTime: explicit[1], approximate: false }
  let time = explicit[0]
  if (!time) {
    const hour = text.match(
      /(?:^|\s)(?:после|к|до|в|около)\s+([01]?\d|2[0-3])(?:\s+час(?:а|ам|ов)?)?(?:\s+(утра|вечера|дня))?$/,
    )
    if (hour) {
      let h = Number(hour[1])
      if (hour[2] && hour[2] !== 'утра' && h < 12) h += 12
      if (h >= 8 || hour[2]) time = hhmm(h * 60)
    }
  }
  if (!time && /полд(?:ень|ню|ня)/.test(text)) time = '12:00'
  if (time) {
    const vague = /примерно|около|приблизительно|где[ -]то|ориентировочно|плюс.минус/.test(text)
    if (/после|не раньше|начиная с/.test(text))
      return { startTime: time, endTime: null, approximate: vague }
    if (/(?:^|\s)(?:до|раньше|не позже|не позднее)\s/.test(text))
      return { startTime: null, endTime: time, approximate: vague }
    if (vague) {
      const minutes = Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
      return {
        startTime: hhmm(Math.max(0, minutes - 30)),
        endTime: hhmm(Math.min(1439, minutes + 30)),
        approximate: true,
      }
    }
    return { startTime: time, endTime: time, approximate: false }
  }
  for (const [pattern, startTime, endTime] of windows) {
    if (pattern.test(text)) return { startTime, endTime, approximate: true }
  }
}

function daySpan(text: string, anchor: string) {
  const parts = text.split(/\s+(?:или|либо|по|до|и)\s+|(?<=[а-я])[-–—](?=[а-я])|\s+[-–—]\s+/)
  const dates = parts
    .map((part) => explicitDate(part, anchor) ?? relativeDate(part, anchor))
    .filter((v): v is string => !!v)
  if (!dates.length) {
    if (/(?:следующ|будущ)[а-я]* недел/.test(text)) {
      const monday = shift(anchor, 7 - ((new Date(anchor).getUTCDay() + 6) % 7))
      return { startDate: monday, endDate: shift(monday, 6) }
    }
    return
  }
  const startDate = dates[0]
  let endDate = dates[dates.length - 1]
  if (endDate < startDate && weekdays.some((prefix) => text.includes(prefix)))
    endDate = shift(endDate, 7)
  if (endDate < startDate) return
  return { startDate, endDate }
}

export function resolveDeadline(
  raw: string | null,
  anchor: string,
  hint?: DeadlineRange | null,
): DeadlineRange | null {
  if (!raw?.trim() || !validDay(anchor)) return null
  const text = clockText(
    raw
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[,;.!]+$/, ''),
  )
  const days = daySpan(text, anchor)
  const clock = times(text)
  // Preserve an unfamiliar expression instead of guessing its meaning.
  if (!days && !clock && !hint) return null
  // A named day on its own does not imply a clock, even if a model guessed one.
  const timeHint = days && !clock ? null : hint
  const range = {
    startDate: days?.startDate ?? hint?.startDate ?? null,
    endDate: days?.endDate ?? hint?.endDate ?? null,
    startTime: clock ? clock.startTime : (timeHint?.startTime ?? null),
    endTime: clock ? clock.endTime : (timeHint?.endTime ?? null),
    approximate: clock?.approximate ?? timeHint?.approximate ?? false,
  }
  return validRange(range)
}

export function validRange(input: unknown): DeadlineRange | null {
  if (!input || typeof input !== 'object') return null
  const { startDate, endDate, startTime, endTime, approximate } = input as DeadlineRange
  if (typeof approximate !== 'boolean') return null
  if ((startDate === null) !== (endDate === null)) return null
  if (startDate !== null && (!validDay(startDate) || !validDay(endDate) || endDate < startDate))
    return null
  for (const time of [startTime, endTime]) {
    if (time !== null && (typeof time !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)))
      return null
  }
  if (!startDate && !startTime && !endTime) return null
  if (startDate === endDate && startTime && endTime && endTime < startTime) return null
  return { startDate, endDate, startTime, endTime, approximate }
}
