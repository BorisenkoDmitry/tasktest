import { createHmac, timingSafeEqual } from 'node:crypto'
import { UnauthorizedException } from '@nestjs/common'

export function verifyLaunch(raw: string, token: string, peer: string, now = Date.now()) {
  try {
    const fields = new URLSearchParams(raw)
    if ([...fields.keys()].length !== new Set(fields.keys()).size) throw new Error()
    const hash = fields.get('hash') || ''
    if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error()
    fields.delete('hash')
    fields.sort()
    const lines = Array.from(fields, ([key, value]) => key + '=' + value)
    if (lines.some((line) => /[\r\n]/.test(line))) throw new Error()
    const key = createHmac('sha256', 'WebAppData').update(token).digest()
    const expected = createHmac('sha256', key).update(lines.join('\n')).digest()
    if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) throw new Error()
    const age = now / 1000 - Number(fields.get('auth_date'))
    const user = JSON.parse(fields.get('user') || 'null')
    if (
      !Number.isFinite(age) ||
      age < -30 ||
      age > 300 ||
      !Number.isSafeInteger(user.id) ||
      String(user.id) !== peer
    )
      throw new Error()
    if (fields.has('chat') && JSON.parse(fields.get('chat')!).type !== 'DIALOG') throw new Error()
    return hash
  } catch {
    throw new UnauthorizedException()
  }
}
