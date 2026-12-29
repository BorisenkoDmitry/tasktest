import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { AppDataSource: db } = require('../dist/database/data-source')
const { MeetingsService } = require('../dist/meetings/meetings.service')
const { parseMinutes } = require('../dist/ai-tunnel/result')
const { JwtService } = require('@nestjs/jwt')

const transcript =
  'Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.'
const sample = {
  summary: 'Выпуск первой версии запланирован на пятницу.',
  tasks: [
    { text: 'Подготовить макет', assignee: 'Аня', deadline: null },
    { text: 'Проверить форму', assignee: 'Борис', deadline: null },
  ],
}

test('Валидация JSON. Отсутствие задач, ошибки формата и незаполненные сроки', () => {
  assert.deepEqual(parseMinutes(JSON.stringify(sample)), sample)
  assert.deepEqual(parseMinutes('{"summary":"Обсудили результаты","tasks":[]}').tasks, [])
  for (const body of [
    '',
    'null',
    '{}',
    '{"summary":" ","tasks":[]}',
    '{"summary":"ok","tasks":[{"text":123}]}',
    '{"summary":"ok","tasks":null}',
  ]) {
    assert.throws(() => parseMinutes(body))
  }
})

async function fixture() {
  const [user] = await db.query(
    'INSERT INTO "user" (email,"roleId","statusId") VALUES ($1,2,1) RETURNING id',
    [randomUUID() + '@example.com'],
  )
  const [session] = await db.query(
    'INSERT INTO "session" ("userId",hash) VALUES ($1,$2) RETURNING id',
    [user.id, randomUUID()],
  )
  const jwt = new JwtService().sign(
    { id: user.id, role: { id: 2 }, sessionId: session.id },
    { expiresIn: 300, secret: process.env.AUTH_JWT_SECRET },
  )
  return {
    id: user.id,
    async send(path, status, method = 'GET', body) {
      const res = await fetch('http://127.0.0.1:3001/api/v1/' + path, {
        method,
        headers: {
          Authorization: 'Bearer ' + jwt,
          ...(body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body instanceof FormData ? body : JSON.stringify(body),
      })
      const data = await res.json().catch(() => null)
      assert.equal(
        res.status,
        status,
        method +
          ' ' +
          path +
          ' ' +
          res.status +
          ' ' +
          JSON.stringify(data?.message ?? data?.errors),
      )
      return data
    },
  }
}
test('Два аккаунта, сохранение версий, задачи, защита от устаревших изменений', async (t) => {
  await db.initialize()
  const ids = []
  t.after(async () => {
    await db.query('DELETE FROM "session" WHERE "userId"=ANY($1)', [ids])
    await db.query('DELETE FROM "user" WHERE id=ANY($1)', [ids])
    await db.destroy()
  })
  const a = await fixture()
  ids.push(a.id)
  const b = await fixture()
  ids.push(b.id)
  await a.send('meetings', 422, 'POST', { transcript: '   ' })
  const rec = await a.send('meetings', 201, 'POST', {
    transcript,
    meetingDate: '2026-09-14',
    title: 'Планёрка',
    ownerId: b.id,
  })
  assert.equal(rec.meetingDate, '2026-09-14')
  await a.send('meetings', 422, 'POST', { transcript, meetingDate: '2026-02-31' })
  const path = 'meetings/' + rec.id
  assert.equal((await a.send(path, 200)).transcript, transcript)
  assert.equal((await b.send('meetings', 200)).length, 0)
  await b.send(path, 404)
  await a.send('meetings', 422, 'POST', { transcript: 'x'.repeat(50001) })
  const data = new FormData()
  data.append(
    'file',
    new Blob(
      [
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
          'base64',
        ),
      ],
      { type: 'image/png' },
    ),
    'tiny.png',
  )
  const photo = await a.send('files/upload', 201, 'POST', data)
  const filename = photo.file.path.split('/').pop()
  t.after(async () => {
    await import('node:fs/promises').then((fs) => fs.unlink('./files/' + filename))
  })
  await b.send('files/' + filename, 404)
  await b.send('auth/me', 422, 'PATCH', { photo: { id: photo.file.id } })
  await b.send(path, 404, 'PATCH', { transcript: 'Чужое', revision: 1 })
  await b.send(path + '/generate', 404, 'POST', { revision: 1 })
  if (!process.env.AITUNNEL_API_KEY) {
    const error = await a.send(path + '/generate', 503, 'POST', { revision: 1 })
    assert.equal(error.errors.analysis, 'missingKey')
    assert.equal((await a.send(path, 200)).transcript, transcript)
    assert.deepEqual(await a.send('meetings/history', 200), [])
  }
  // Exercise the real transaction using a local fixture. No HTTP call to the provider.
  const service = new MeetingsService(db, {
    summarize: async (text) => {
      assert.equal(text, transcript)
      return parseMinutes(JSON.stringify(sample))
    },
  })
  await assert.rejects(
    new MeetingsService(db, {
      summarize: async () => ({ summary: 'Ошибка отката', tasks: [{ text: null }] }),
    }).generate(a.id, rec.id, 1),
  )
  assert.equal((await a.send(path, 200)).revision, 1)
  assert.deepEqual(await a.send('meetings/history', 200), [])
  const { result } = await service.generate(a.id, rec.id, 1)
  assert.equal(result.tasks.length, 2)
  const history = 'meetings/history/' + result.id
  const task = 'tasks/' + result.tasks[0].id
  assert.equal((await a.send(history, 200)).result.summary, sample.summary)
  assert.equal((await a.send('meetings', 200))[0].total, 2)
  assert.equal((await a.send('meetings/history', 200))[0].id, result.id)
  assert.deepEqual(await b.send('meetings/history', 200), [])
  await b.send(history, 404)
  const item = { text: 'Согласовать макет', assignee: 'Аня', deadline: 'завтра' }
  await b.send(task, 404, 'PATCH', item)
  await b.send(task + '/state', 404, 'PATCH', { done: true })
  await b.send('tasks/result/' + result.id, 404, 'POST', item)
  await assert.rejects(
    db.query('INSERT INTO meeting_task ("ownerId","resultId",position,text) VALUES ($1,$2,99,$3)', [
      b.id,
      result.id,
      'test',
    ]),
    { code: '23503' },
  )
  await a.send(task + '/state', 200, 'PATCH', { done: true })
  await a.send(task, 200, 'PATCH', item)
  await a.send('tasks/result/' + result.id, 201, 'POST', { ...item, assignee: null })
  const current = await a.send(path, 200)
  assert.equal(current.result.tasks[0].done, true)
  assert.equal(current.result.tasks[0].deadline, 'завтра')
  assert.equal(current.result.tasks[0].deadlineRange.startDate, '2026-09-15')
  assert.equal(current.result.tasks[0].deadlineRange.startTime, null)
  assert.equal(current.result.tasks[2].deadlineRange.endDate, '2026-09-15')
  assert.equal((await a.send(history, 200)).meetingDate, '2026-09-14')
  assert.equal(current.result.tasks.length, 3)
  const board = await a.send('tasks', 200)
  assert.equal(board.length, 3)
  assert.equal(board[0].deadlineRange.startDate, '2026-09-15')
  assert.deepEqual(await b.send('tasks', 200), [])
  await b.send(task + '/comments', 404)
  await b.send(task + '/comments', 404, 'POST', { body: 'Чужой' })
  await a.send(task + '/comments', 201, 'POST', { body: 'Проверено' })
  const thread = await a.send(task + '/comments', 200)
  assert.equal(thread[0].body, 'Проверено')
  assert.ok(thread[0].author && thread[0].createdAt)
  await a.send(task + '/state', 200, 'PATCH', { status: 'doing' })
  await b.send(task + '/state', 404, 'PATCH', { status: 'done' })
  assert.equal((await a.send(path, 200)).result.tasks[0].status, 'doing')
  await a.send(task, 422, 'PATCH', { ...item, status: 'unknown' })
  const edited = await a.send(task, 200, 'PATCH', {
    ...item,
    status: 'done',
    deadline: '2026-09-15 – 2026-09-17 10:30–17:00',
  })
  assert.equal(edited.done, true)
  assert.equal(edited.deadlineRange.endTime, '17:00')
  assert.equal(edited.deadlineRange.endDate, '2026-09-17')
  await assert.rejects(
    db.query('INSERT INTO task_comment ("ownerId","taskId",body) VALUES($1,$2,$3)', [
      b.id,
      result.tasks[0].id,
      'Проверка',
    ]),
    { code: '23503' },
  )
  await a.send(path, 409, 'PATCH', { transcript: 'старая вкладка', revision: 1 })
  const second = await new MeetingsService(db, {
    summarize: async () => ({ summary: 'Обсудили выпуск.', tasks: [] }),
  }).generate(a.id, rec.id, 2)
  assert.equal(second.result.tasks.length, 0)
  assert.deepEqual(await a.send('tasks', 200), [])
  assert.equal((await a.send(path, 200)).versions.length, 2)
  assert.equal((await a.send(task + '/comments', 200)).length, 1)
  assert.equal((await a.send('meetings/history', 200)).length, 2)
  assert.equal((await a.send(history, 200)).result.tasks.length, 3)
  await a.send(path, 200, 'PATCH', { revision: 3, transcript: 'Другая расшифровка' })
  assert.equal((await a.send(path, 200)).result, null)
  assert.equal((await a.send(history, 200)).transcript, transcript)
  assert.equal((await a.send('meetings', 200)).length, 1)
})
