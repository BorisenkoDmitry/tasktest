import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import pg from 'pg'

const base = 'http://127.0.0.1:3001/api/v1'
const mail = 'http://mail:8025/api/v1'
const pending = process.env.AUTH_REQUIRE_EMAIL_CONFIRMATION === 'true'
const email = randomUUID() + '@example.com'
const password = randomUUID()
const account = { email, password, firstName: 'Анна', lastName: 'Крылова' }
const sql = new pg.Client({
  host: 'db',
  database: process.env.DATABASE_NAME,
  user: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
})

async function request(path, status, body, token, method = 'POST', cookie) {
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (cookie) headers.Cookie = cookie
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json'
  const res = await fetch(base + path, {
    method,
    headers,
    body: body instanceof FormData ? body : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  assert.equal(
    res.status,
    status,
    method + ' ' + path + ' ' + res.status + ' ' + JSON.stringify(data.errors ?? data.message),
  )
  return { ...data, cookie: res.headers.get('set-cookie')?.split(';')[0] }
}

async function mailbox(path, recipient = email) {
  for (let n = 0; n < 12; n++) {
    const { messages } = await (await fetch(mail + '/messages')).json()
    for (const entry of messages.filter((m) => m.To.some((to) => to.Address === recipient))) {
      const msg = await (await fetch(mail + '/message/' + entry.ID)).json()
      const link = msg.Text.split(/\s/).find((word) => word.includes(path + '?'))
      if (link) return new URL(link).searchParams.get('hash')
    }
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  throw Error('Нет тестового письма ' + path)
}

test('Регистрация, почта, профиль, обновление сессии, смена и восстановление пароля, блокировка', async (t) => {
  await sql.connect()
  const photos = []
  const alternate = randomUUID() + '@example.invalid'
  t.after(async () => {
    await sql.query(
      'DELETE FROM "session" WHERE "userId" IN (SELECT id FROM "user" WHERE email=$1)',
      [email],
    )
    await sql.query('DELETE FROM "user" WHERE email=$1', [email])
    for (const photo of photos) {
      await sql.query('DELETE FROM file WHERE id=$1', [photo.id])
      await import('node:fs/promises').then((fs) =>
        fs.unlink('./files/' + photo.path.split('/').pop()),
      )
    }
    const { messages } = await (await fetch(mail + '/messages')).json()
    for (const msg of messages.filter((m) => m.To.some((to) => [email, alternate].includes(to.Address))))
      await fetch(mail + '/messages', {
        method: 'DELETE',
        body: JSON.stringify({ IDs: [msg.ID] }),
        headers: { 'Content-Type': 'application/json' },
      })
    await sql.end()
  })
  const login = (pass, code = 200) => request('/auth/email/login', code, { email, password: pass })
  await request('/auth/email/register', 422, {})
  await request('/auth/email/register', 422, { ...account, password: 'short' })
  await request('/auth/email/register', 422, { ...account, email: 'invalid' })
  const created = await request('/auth/email/register', pending ? 204 : 200, {
    ...account,
    role: { id: 1 },
    status: { id: 1 },
  })
  await request('/auth/email/register', 422, { ...account, email: email.toUpperCase() })
  if (pending) {
    assert.ok(!created.cookie && !created.token)
    await login(password, 422)
    const hash = await mailbox('/confirm-email')
    assert.ok(hash)
    await request('/auth/email/confirm', 204, { hash })
  } else {
    assert.ok(created.cookie && created.token && !created.refreshToken)
    assert.equal(created.user.role.id, 2)
    assert.equal(created.user.status.id, 1)
    assert.ok(!created.user.password)
    const { messages } = await (await fetch(mail + '/messages')).json()
    assert.ok(!messages.some(m => m.To.some(to => to.Address === email)))
    const refreshed = await request('/auth/refresh', 200, undefined, null, 'POST', created.cookie)
    const profile = await request('/auth/me', 200, undefined, refreshed.token, 'GET')
    assert.equal(profile.id, created.user.id)
    await request('/auth/logout', 204, undefined, refreshed.token)
    await request('/auth/me', 401, undefined, refreshed.token, 'GET')
    await sql.query('UPDATE "user" SET "statusId"=2 WHERE email=$1', [email])
    await login('incorrect', 422)
    const status = await sql.query('SELECT "statusId" FROM "user" WHERE email=$1', [email])
    assert.equal(status.rows[0].statusId, 2)
  }
  await login('incorrect', 422)
  const a = await login(password)
  assert.ok(a.cookie && a.token && !a.refreshToken)
  assert.equal(a.user.role.id, 2)
  assert.equal(a.user.status.id, 1)
  assert.ok(!a.user.password)
  const me = (token, code = 200) => request('/auth/me', code, undefined, token, 'GET')
  await request('/users', 403, undefined, a.token, 'GET')
  const rotated = await request('/auth/refresh', 200, undefined, null, 'POST', a.cookie)
  await request('/auth/refresh', 401, undefined, null, 'POST', a.cookie)
  await me(rotated.token)
  const form = new FormData()
  form.append(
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
    'avatar.png',
  )
  const { file } = await request('/files/upload', 201, form, a.token)
  photos.push(file)
  const patch = (data, code = 200) => request('/auth/me', code, data, a.token, 'PATCH')
  await patch({ firstName: 'Анна-Мария', photo: { id: file.id }, role: { id: 1 } })
  const user = await me(a.token)
  assert.equal(user.firstName, 'Анна-Мария')
  assert.equal(user.photo.id, file.id)
  assert.equal(user.role.id, 2)
  const path = 'http://127.0.0.1:3001' + user.photo.path
  assert.equal((await fetch(path)).status, 401)
  assert.equal((await fetch(path, { headers: { Authorization: 'Bearer ' + a.token } })).status, 200)
  const next = randomUUID()
  await patch({ oldPassword: 'wrong', password: next }, 422)
  await patch({ oldPassword: password, password: next })
  await login(password, 422)
  const b = await login(next)
  await request('/auth/me', 200, { email: alternate }, b.token, 'PATCH')
  assert.equal((await me(b.token)).email, email)
  assert.ok(await mailbox('/confirm-new-email', alternate))
  await request('/auth/email/confirm/new', 422, { hash: 'invalid' })
  assert.equal((await me(b.token)).email, email)
  await request('/auth/logout', 204, undefined, b.token)
  await me(b.token, 401)
  await request('/auth/forgot/password', 204, { email })
  const reset = await mailbox('/password-change')
  assert.ok(reset)
  await request('/auth/reset/password', 204, { hash: reset, password })
  await me(a.token, 401)
  const c = await login(password)
  await sql.query('UPDATE "user" SET "roleId"=1 WHERE email=$1', [email])
  const admin = await login(password)
  const page = await request('/users?limit=15&page=1', 200, undefined, admin.token, 'GET')
  assert.ok(Array.isArray(page.data))
  assert.ok(page.data.every((u) => !u.password && u.role && u.status))
  await request('/users/' + a.user.id + '/access', 403, { status: 3 }, admin.token, 'PATCH')
  await sql.query('UPDATE "user" SET "roleId"=2 WHERE email=$1', [email])
  await request('/users', 403, undefined, admin.token, 'GET')
  await sql.query('UPDATE "user" SET "statusId"=3 WHERE email=$1', [email])
  await me(c.token, 401)
  await login(password, 422)
  await request('/auth/email/register', 422, account)
  const blocked = await sql.query('SELECT "statusId" FROM "user" WHERE email=$1', [email])
  assert.equal(blocked.rows[0].statusId, 3)
})
