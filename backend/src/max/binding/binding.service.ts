import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import { DataSource } from 'typeorm'
import { randomBytes } from 'node:crypto'
import { MaxApi, MaxError } from '../transport/max-api'
import { TokenVault, digest } from './token-vault'
export interface Bot {
  id: string
  owner: number
  bot: string
  username: string
  vault: string
  peer: string | null
  mode: string | null
  zone: string
  marker: string | null
  started: Date
}
export function webOrigin() {
  const url = process.env.MAX_PUBLIC_URL || 'http://localhost:5173'
  const origin = new URL(url)
  if (origin.protocol !== 'https:' && origin.hostname !== 'localhost')
    throw new Error('Invalid public URL')
  return origin.origin
}
@Injectable()
export class BindingService {
  constructor(
    private db: DataSource,
    private api: MaxApi,
    private vault: TokenVault,
  ) {}
  async status(owner: number) {
    const [bot] = await this.db.query(
      'SELECT id,username,peer IS NOT NULL AS linked,health,zone FROM max_bot WHERE owner=$1',
      [owner],
    )
    return {
      bot:
        bot && process.env.MAX_POLLING === 'false' ? { ...bot, health: 'paused' } : (bot ?? null),
      mini: webOrigin().startsWith('https:') && bot ? webOrigin() + '/max/' + bot.id : null,
    }
  }
  async connect(owner: number, token: string, zone: string) {
    try {
      new Intl.DateTimeFormat('ru', { timeZone: zone })
    } catch {
      throw new BadRequestException()
    }
    const me = await this.api.me(token).catch((err) => {
      if (err instanceof MaxError && [401, 403].includes(err.status))
        throw new BadRequestException({ errors: { max: 'invalidBot' } })
      throw new ServiceUnavailableException({ errors: { max: 'unavailableBot' } })
    })
    if (
      !me.is_bot ||
      !Number.isSafeInteger(me.user_id) ||
      (me.username != null && !/^@?[a-zA-Z0-9_.-]+$/.test(me.username))
    )
      throw new BadRequestException()
    const rows = await this.db.query(
      `INSERT INTO max_bot(owner,bot,username,vault,zone)
 VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id`,
      [
        owner,
        me.user_id,
        me.username?.replace(/^@/, '') ?? '',
        this.vault.seal(owner, token),
        zone,
      ],
    )
    if (!rows.length) throw new ConflictException({ errors: { max: 'botBusy' } })
    return this.status(owner)
  }
  async issue(owner: number) {
    const code = randomBytes(16).toString('hex')
    const [, count] = await this.db.query(
      `UPDATE max_bot SET challenge=$2,expires=now()+interval '10 minutes'
 WHERE owner=$1 AND peer IS NULL`,
      [owner, digest(code)],
    )
    if (!count) throw new NotFoundException()
    return { code }
  }
  async bind(bot: Bot, peer: string, code: string) {
    if (!/^[a-f0-9]{32}$/.test(code)) return false
    const [, count] = await this.db.query(
      `UPDATE max_bot SET peer=$3,challenge=NULL,expires=NULL
 WHERE owner=$1 AND id=$2 AND peer IS NULL AND expires>now() AND challenge=$4`,
      [bot.owner, bot.id, peer, digest(code)],
    )
    return count === 1
  }
  async disconnect(owner: number) {
    await this.db.query('DELETE FROM max_bot WHERE owner=$1', [owner])
    return { connected: false }
  }
}
