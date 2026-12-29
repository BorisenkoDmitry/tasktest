import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { resolveDeadline, validRange } = require('../dist/tasks/deadline')
const monday = '2026-09-14'
test('Дата без названных часов не наследует время от модели', () => {
  const hint = {
    startDate: monday,
    endDate: monday,
    startTime: '12:00',
    endTime: '12:00',
    approximate: false,
  }
  const dateOnly = resolveDeadline('в понедельник', monday, hint)
  assert.equal(dateOnly.startTime, null)
  assert.equal(dateOnly.endTime, null)
  assert.equal(resolveDeadline(null, monday, hint), null)
})
test('Ручной интервал сохраняет календарные даты и границы', () => {
  assert.deepEqual(resolveDeadline('2026-09-15 – 2026-09-17 10:30–17:00', monday), {
    startDate: '2026-09-15',
    endDate: '2026-09-17',
    startTime: '10:30',
    endTime: '17:00',
    approximate: false,
  })
})
const tuesday = '2026-09-15'
const wednesday = '2026-09-16'

for (const [
  raw,
  startDate,
  startTime = null,
  endTime = null,
  approximate = false,
  endDate = startDate,
] of [
  ['к вечеру среды', wednesday, '18:00', '21:00', true],
  ['к обеду во вторник', tuesday, '12:00', '14:00', true],
  ['завтра в обед', tuesday, '12:00', '14:00', true],
  ['завтра где-то после 18.00', tuesday, '18:00', null, true],
  ['через неделю в 18.30 в этот же день', '2026-09-21', '18:30', '18:30'],
  ['на следующей неделе во вторник в 18.30', '2026-09-22', '18:30', '18:30'],
  ['в следующую среду', '2026-09-23'],
  ['в понедельник или во вторник', monday, null, null, false, tuesday],
  ['в пятницу или в понедельник', '2026-09-18', null, null, false, '2026-09-21'],
  ['примерно в понедельник или во вторник', monday, null, null, false, tuesday],
  ['завтра до 16:00', tuesday, null, '16:00'],
  ['завтра с 8:30 до 10:15', tuesday, '08:30', '10:15'],
  ['около 18.30 в среду', wednesday, '18:00', '19:00', true],
  ['завтра утром в 09:00', tuesday, '09:00', '09:00'],
  ['послезавтра', wednesday],
  ['18 сентября 2026 года в 18:30', '2026-09-18', '18:30', '18:30'],
  ['в следующую пятницу в 18.00', '2026-09-25', '18:00', '18:00'],
  ['через два дня', wednesday],
  ['на следующей неделе', '2026-09-21', null, null, false, '2026-09-27'],
  ['31.12.2026', '2026-12-31'],
  ['к 18:30', null, '18:30', '18:30'],
]) {
  test(raw, () =>
    assert.deepEqual(resolveDeadline(raw, monday), {
      startDate,
      endDate,
      startTime,
      endTime,
      approximate,
    }),
  )
}

test('Смена года, високосный день и отсутствие срока', () => {
  assert.equal(resolveDeadline('через неделю', '2026-12-29').startDate, '2027-01-05')
  assert.equal(resolveDeadline('завтра', '2028-02-28').startDate, '2028-02-29')
  assert.equal(resolveDeadline(null, monday), null)
  assert.equal(resolveDeadline('после согласования бюджета', monday), null)
  assert.equal(resolveDeadline('31 февраля 2026', monday), null)
})
test('Сервер проверяет границы модели и сохраняет точные слова участника', () => {
  const bad = {
    startDate: monday,
    endDate: monday,
    startTime: '19:00',
    endTime: '17:00',
    approximate: false,
  }
  assert.equal(validRange(bad), null)
  assert.equal(validRange({ ...bad, endTime: '27:00' }), null)
  assert.equal(validRange({ ...bad, startDate: '2026-02-31', endTime: null }), null)
  const wrongHint = { ...bad, startTime: '06:00', endTime: '09:00' }
  assert.equal(resolveDeadline('завтра в 18.30', monday, wrongHint).startTime, '18:30')
  assert.equal(resolveDeadline(null, monday, wrongHint), null)
})
