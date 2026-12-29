import tls from 'node:tls'
import { X509Certificate } from 'node:crypto'
import test from 'node:test'
import https from 'node:https'
import { Readable, Writable } from 'node:stream'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { randomUUID, randomBytes, createHmac } from 'node:crypto'
const require = createRequire(import.meta.url)
const { requestMax } = require('../dist/max/transport/max-https')

const { BindingService } = require('../dist/max/binding/binding.service')
const { TokenVault } = require('../dist/max/binding/token-vault')
const { DialogService } = require('../dist/max/handlers/dialog.service')
const { PollingService } = require('../dist/max/transport/polling.service')
const { MaxApi } = require('../dist/max/transport/max-api')
const { MiniController } = require('../dist/max/mini/mini.controller')
const { ContextService } = require('../dist/max/mcp/context.service')
const { QuestionsService, localDay } = require('../dist/max/mcp/questions.service')
const { MeetingsService } = require('../dist/meetings/meetings.service')
const { AiTunnelService } = require('../dist/ai-tunnel/ai-tunnel.service')
const { ConfigService } = require('@nestjs/config')
const fake = randomBytes(32).toString('hex')
const vault = new TokenVault(
  new ConfigService({ MAX_ENCRYPTION_KEY: randomBytes(32).toString('hex') }),
)
const start = new Date('2026-09-14T21:15:00Z')
function update(text, mid = randomUUID(), id = 123) {
  return {
    update_type: 'message_created',
    timestamp: Date.now(),
    message: {
      recipient: { chat_type: 'dialog' },
      sender: { user_id: id, is_bot: false },
      body: { text, mid },
    },
  }
}
function launch(id, token = fake, age = 0) {
  const data = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000) - age),
    user: JSON.stringify({ id }),
    chat: '{"type":"DIALOG","id":9}',
  })
  const secret = createHmac('sha256', 'WebAppData').update(token).digest()
  const lines = [...data]
    .map(([k, v]) => k + '=' + v)
    .sort()
    .join('\n')
  data.set('hash', createHmac('sha256', secret).update(lines).digest('hex'))
  return data.toString()
}
test('Часовой пояс и шифрование с привязкой к владельцу', () => {
  assert.equal(localDay('Europe/Moscow', start), '2026-09-15')
  assert.equal(localDay('UTC', start), '2026-09-14')
  const box = vault.seal(7, fake)
  assert.ok(!box.includes(fake))
  assert.ok(vault.open(7, box) === fake)
  assert.throws(() => vault.open(8, box))
})
function stubHttps(t, respond, statusCode = 200, location) {
  t.mock.method(https, 'request', (url, options, callback) => {
    let sent = ''
    return new Writable({
      write(chunk, encoding, next) {
        sent += chunk.toString()
        next()
      },
      final(next) {
        const payload = respond(url, options, sent)
        const res = Readable.from([JSON.stringify(payload)])
        res.statusCode = statusCode
        res.headers = location ? { location } : {}
        callback(res)
        next()
      },
    })
  })
}
const pinnedRoot = 'D26D2D0231B7C39F92CC738512BA54103519E4405D68B5BD703E9788CA8ECF31'
const fingerprint = (pem) => new X509Certificate(pem).fingerprint256.replaceAll(':', '')

test('Only the private MAX connection trusts the additional root; all requests keep hostname and peer validation', async (t) => {
  const globalAgent = https.globalAgent
  const defaults = (tls.getCACertificates?.('default') ?? tls.rootCertificates).map(fingerprint)
  const globalFetch = globalThis.fetch
  const ordinaryAgent = new https.Agent()
  const seen = []
  stubHttps(t, (url, opts) => {
    assert.equal(url.protocol, 'https:')
    assert.equal(url.hostname, 'platform-api2.max.ru')
    assert.equal(url.port, '')
    assert.equal(opts.servername, url.hostname)
    assert.equal(opts.rejectUnauthorized, true)
    assert.equal(opts.agent.options.rejectUnauthorized, true)
    assert.equal(opts.agent.options.checkServerIdentity, undefined)
    assert.notEqual(opts.agent, globalAgent)
    const cas = opts.agent.options.ca.map(fingerprint)
    assert.equal(cas.at(-1), pinnedRoot)
    assert.deepEqual(cas.slice(0, -1), tls.rootCertificates.map(fingerprint))
    assert.ok(!opts.headers.Authorization)
    seen.push(url.pathname)
    return { is_bot: true, user_id: 42 }
  })
  const api = new MaxApi()
  await api.me('')
  assert.deepEqual(seen, ['/me'])
  assert.deepEqual(
    (tls.getCACertificates?.('default') ?? tls.rootCertificates).map(fingerprint),
    defaults,
  )
  assert.equal(https.globalAgent, globalAgent)
  assert.equal(https.globalAgent.options.ca, undefined)
  assert.equal(ordinaryAgent.options.ca, undefined)
  assert.equal(new https.Agent().options.ca, undefined)
  assert.equal(globalThis.fetch, globalFetch)
})
test('The MAX transport rejects foreign origins, other ports, embedded credentials and HTTP before I/O', async (t) => {
  const blocked = t.mock.method(https, 'request', () => {
    throw new Error('No socket expected')
  })
  for (const path of [
    'https://other.invalid/me',
    '//other.invalid/me',
    'blob:https://platform-api2.max.ru/me',
    'https://platform-api2.max.ru.evil.invalid/me',
    'http://platform-api2.max.ru/me',
    'https://platform-api2.max.ru:444/me',
    'https://test@platform-api2.max.ru/me',
    'https://platform-api2.max.ru./me',
  ]) {
    await assert.rejects(requestMax(path, fake), /Unexpected MAX origin/)
  }
  assert.equal(blocked.mock.callCount(), 0)
})
test('MAX 302 is a terminal error; no redirect or response body reaches the caller', async (t) => {
  let requests = 0
  stubHttps(
    t,
    () => {
      requests++
      return { message: 'ignored' }
    },
    302,
    'https://other.invalid/me',
  )
  await assert.rejects(
    new MaxApi().me(fake),
    (e) => e.status === 302 && !JSON.stringify(e).includes(fake),
  )
  assert.equal(requests, 1)
})
test('AI uses ordinary fetch and has no access to the MAX TLS agent', async (t) => {
  const blocked = t.mock.method(https, 'request', () => {
    throw Error('Unexpected MAX request')
  })
  t.mock.method(globalThis, 'fetch', async (url, settings) => {
    assert.notEqual(new URL(url).hostname, 'platform-api2.max.ru')
    assert.equal(settings.agent, undefined)
    assert.equal(settings.dispatcher, undefined)
    assert.equal(settings.ca, undefined)
    return Response.json({}, { status: 429 })
  })
  const ai = new AiTunnelService(new ConfigService({ AITUNNEL_API_KEY: 'stub' }))
  await assert.rejects(ai.summarize('Тест', '2026-09-14'), (e) => e.status === 429)
  assert.equal(blocked.mock.callCount(), 0)
})
test('Транспорт MAX проверяет бота и отправляет клавиатуру в личный диалог', async (t) => {
  const seen = []
  stubHttps(t, (url, params, body) => {
    assert.ok(!url.href.includes(fake) && params.headers.Authorization === fake)
    assert.equal(url.origin, 'https://platform-api2.max.ru')
    assert.equal(params.servername, url.hostname)
    assert.equal(params.rejectUnauthorized, true)
    assert.equal(params.agent.options.rejectUnauthorized, true)
    assert.notEqual(params.agent, https.globalAgent)
    seen.push(url.href)
    if (url.pathname === '/me') return { is_bot: true, user_id: 42, username: 'test' }
    if (url.pathname === '/updates') return { updates: [], marker: 51 }
    const buttons = JSON.parse(body).attachments[0].payload.buttons.flat()
    assert.deepEqual(
      buttons.map((b) => b.text),
      ['Обработать встречу', 'Задать вопрос', 'Встречи и задачи'],
    )
    return { success: true }
  })
  const api = new MaxApi()
  assert.equal((await api.me(fake)).user_id, 42)
  assert.equal(String((await api.updates(fake, '50')).marker), '51')
  await api.send(fake, '123', 'Меню', 'test', true)
  assert.ok(seen[2].endsWith('messages?user_id=123'))
})
test('Код, подпись, polling, идемпотентность, владелец, MCP и отключение', async (t) => {
  const { AppDataSource: db } = require('../dist/database/data-source')
  await db.initialize()
  const ids = []
  t.after(async () => {
    await db.query('DELETE FROM "user" WHERE id=ANY($1)', [ids])
    await db.destroy()
  })
  for (let i = 0; i < 2; i++) {
    const [u] = await db.query(
      'INSERT INTO "user"(email,"roleId","statusId") VALUES ($1,2,1) RETURNING id',
      [randomUUID() + '@example.invalid'],
    )
    ids.push(u.id)
  }
  const [a, b] = ids
  const api = {
    me: async () => ({
      user_id: Math.floor(Math.random() * 1e10) + 1,
      username: 'test_bot',
      is_bot: true,
    }),
  }
  const binding = new BindingService(db, api, vault)
  await db.query('UPDATE "user" SET "statusId"=2 WHERE id=$1', [a])
  const { bot } = await binding.connect(a, fake, 'Europe/Moscow')
  assert.ok(!JSON.stringify(bot).includes(fake))
  assert.equal((await binding.status(b)).bot, null)
  const current = async () => (await db.query('SELECT * FROM max_bot WHERE owner=$1', [a]))[0]
  const { code } = await binding.issue(a)
  const questions = new QuestionsService(
    new ContextService(db),
    new ConfigService({ AITUNNEL_API_KEY: 'stub' }),
  )
  let calls = 0
  const ai = {
    summarize: async () => {
      calls++
      return {
        summary: 'Тестовая встреча',
        tasks: [{ text: 'Проверить сборку', assignee: null, deadline: 'завтра в обед' }],
      }
    },
  }
  const meetings = new MeetingsService(db, ai)
  const dialog = new DialogService(db, binding, meetings, questions)
  const group = update(code)
  group.message.recipient.chat_type = 'chat'
  assert.equal(await dialog.handle(await current(), group), undefined)
  await dialog.handle(await current(), update('start'))
  assert.equal((await current()).peer, null)
  await dialog.handle(await current(), update(code))
  assert.equal((await current()).peer, '123')
  assert.equal(await binding.bind(await current(), '456', code), false)
  assert.equal(
    await dialog.handle(await current(), update('Обработать встречу', undefined, 456)),
    undefined,
  )
  const mini = new MiniController(db, vault)
  const dto = { connection: bot.id, data: launch(123) }
  for (const data of [
    launch(124),
    launch(123, 'wrong'),
    launch(123, fake, 3600),
    dto.data + '&user=1',
  ]) {
    await assert.rejects(mini.launch({ ...dto, data }))
  }
  await db.query('UPDATE "user" SET "statusId"=1 WHERE id=$1', [a])
  const { session } = await mini.launch(dto)
  await db.query('UPDATE "user" SET "statusId"=2 WHERE id=$1', [a])
  await assert.rejects(mini.launch(dto))
  const message = update('Проверить сборку')
  const queue = [update('Обработать встречу'), update('  '), message, message]
  const replies = []
  const transport = {
    updates: async () => ({ updates: queue, marker: '401' }),
    send: async (_, peer, reply) => {
      assert.equal(peer, '123')
      replies.push(reply)
    },
  }
  const worker = new PollingService(db, transport, vault, dialog)
  const send = transport.send
  let failOnce = true
  transport.send = async (...args) => {
    if (failOnce && args[2].includes('/meetings/')) {
      failOnce = false
      throw new Error('test: lost connection')
    }
    await send(...args)
  }
  await worker.poll(await current())
  assert.equal((await current()).health, 'error')
  const [stored] = await db.query(
    'SELECT pending FROM max_event WHERE owner=$1 AND pending IS NOT NULL',
    [a],
  )
  assert.ok(stored.pending && !stored.pending.includes('Проверить сборку'))
  await worker.poll(await current())
  assert.equal(
    (await db.query('SELECT event FROM max_event WHERE owner=$1 AND pending IS NOT NULL', [a]))
      .length,
    0,
  )
  assert.equal(calls, 1)
  assert.equal((await current()).marker, '401')
  assert.match(replies.at(-1), /Проверить сборку/)
  const rows = await meetings.list(a)
  assert.equal(rows.length, 1)
  const context = new ContextService(db)
  assert.equal((await context.select(b, { field: 'all' })).rows.length, 0)
  const date = rows[0].meetingDate
  assert.equal((await context.select(a, { field: 'meeting', date })).rows.length, 1)
  const tomorrow = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10)
  assert.equal(
    (await context.select(a, { field: 'deadline', date: tomorrow, status: 'open' })).rows.length,
    1,
  )
  assert.equal((await context.select(a, { field: 'deadline', date })).rows.length, 0)
  assert.deepEqual((await context.select(b, { field: 'all', owner: a })).rows, [])
  const [task] = await db.query('SELECT id FROM meeting_task WHERE "ownerId"=$1', [a])
  await db.query('INSERT INTO task_comment ("ownerId","taskId",body) VALUES($1,$2,$3)', [
    a,
    task.id,
    'Личный комментарий',
  ])
  assert.equal(
    (await context.select(a, { field: 'all', term: 'личный' })).rows[0].comments,
    'Личный комментарий',
  )
  assert.deepEqual((await context.select(b, { field: 'all', term: 'личный' })).rows, [])
  const answers = [
    { field: 'meeting', date: null, term: null, status: null },
    { answer: 'Проверить сборку', sources: [1] },
  ]
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ choices: [{ message: { content: JSON.stringify(answers.shift()) } }] }),
  )
  assert.ok(
    (await questions.answer(a, 'Что обсуждали сегодня?', 'Europe/Moscow')).includes(rows[0].id),
  )
  await db.query('UPDATE "user" SET "statusId"=1 WHERE id=$1', [a])
  assert.equal((await fetchLocal(session)).status, 200)
  const headers = { authorization: 'Bearer ' + session }
  assert.equal((await originalFetch('http://127.0.0.1:3001/api/v1/max', { headers })).status, 401)
  const botAnswer = await originalFetch('http://127.0.0.1:3001/api/v1/meetings', { headers })
  assert.equal(botAnswer.status, 200)
  assert.equal((await botAnswer.json()).length, 1)
  await binding.disconnect(a)
  assert.equal((await db.query('SELECT owner FROM max_session WHERE owner=$1', [a])).length, 0)
  const res = await fetchLocal(session)
  assert.equal(res.status, 401)
})
const fetchLocal = async (session) =>
  originalFetch('http://127.0.0.1:3001/api/v1/tasks', {
    headers: { authorization: 'Bearer ' + session },
  })
const originalFetch = globalThis.fetch

test('Ошибка AI сохраняет понятную причину для повторного запроса', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 429 }))
  await assert.rejects(
    new AiTunnelService(new ConfigService({ AITUNNEL_API_KEY: 'stub' })).summarize(
      'Встреча',
      '2026-09-14',
    ),
    (e) => e.status === 429,
  )
})
