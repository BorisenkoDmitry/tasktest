import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { MaxApi, MaxError } from './max-api'
import { TokenVault } from '../binding/token-vault'
import { DialogService } from '../handlers/dialog.service'
import { type Bot, webOrigin } from '../binding/binding.service'

@Injectable()
export class PollingService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout
  private active = new Set<string>()
  private cooldown = new Map<string, number>()
  constructor(
    private db: DataSource,
    private api: MaxApi,
    private vault: TokenVault,
    private dialog: DialogService,
  ) {}
  onModuleInit() {
    if (process.env.MAX_POLLING === 'false') return
    this.timer = setInterval(() => void this.scan().catch(() => undefined), 1500)
  }
  onModuleDestroy() {
    clearInterval(this.timer)
  }
  private async scan() {
    const bots: Bot[] = await this.db.query(`SELECT b.* FROM max_bot b JOIN "user" u ON u.id=b.owner
 WHERE u."deletedAt" IS NULL AND u."statusId"=1 AND b.health<>'revoked'`)
    for (const bot of bots) {
      if (this.active.has(bot.id) || (this.cooldown.get(bot.id) ?? 0) > Date.now()) continue
      this.cooldown.delete(bot.id)
      this.active.add(bot.id)
      void this.poll(bot)
        .catch(() => undefined)
        .finally(() => this.active.delete(bot.id))
    }
  }
  async poll(bot: Bot) {
    try {
      const token = this.vault.open(bot.owner, bot.vault)
      await this.retryReplies(token, bot)
      const batch = await this.api.updates(token, bot.marker)
      for (const event of batch.updates) {
        if (!['bot_started', 'message_created'].includes(event.update_type)) continue
        const [current]: Bot[] = await this.db.query(
          'SELECT * FROM max_bot WHERE owner=$1 AND id=$2',
          [bot.owner, bot.id],
        )
        if (!current) return
        const reply = await this.dialog.handle(current, event)
        if (!reply) continue
        const [recipient] = await this.db.query(
          'SELECT peer FROM max_bot WHERE owner=$1 AND id=$2',
          [bot.owner, bot.id],
        )
        if (!recipient) return
        const sender = String(event.message?.sender?.user_id ?? event.user?.user_id)
        if (recipient.peer && recipient.peer !== sender) continue
        if (!recipient.peer) {
          await this.api.send(token, sender, reply, current.username, false)
          continue
        }
        // Persist the response before calling MAX. Redelivery must never invoke AI twice.
        const mid = event.message?.body.mid
        if (mid)
          await this.db.query(
            'UPDATE max_event SET pending=$3 WHERE connection=$1 AND event=$2 AND owner=$4',
            [bot.id, mid, this.vault.seal(bot.owner, reply), bot.owner],
          )
        await this.sendReply(token, { ...current, peer: recipient.peer }, reply, mid)
      }
      await this.db.query(
        "UPDATE max_bot SET marker=COALESCE($2,marker),health='online' WHERE id=$1",
        [bot.id, batch.marker],
      )
    } catch (error) {
      this.cooldown.set(bot.id, Date.now() + 15000)
      const health =
        error instanceof MaxError && [401, 403].includes(error.status) ? 'revoked' : 'error'
      await this.db.query('UPDATE max_bot SET health=$2 WHERE id=$1', [bot.id, health])
    }
  }

  private async retryReplies(token: string, bot: Bot) {
    const pending: { event: string; pending: string; peer: string }[] = await this.db.query(
      `
 SELECT e.event,e.pending,b.peer FROM max_event e JOIN max_bot b ON (b.id,b.owner)=(e.connection,e.owner)
 WHERE e.owner=$1 AND e.connection=$2 AND e.pending IS NOT NULL AND b.peer IS NOT NULL ORDER BY e.created`,
      [bot.owner, bot.id],
    )
    for (const row of pending)
      await this.sendReply(
        token,
        { ...bot, peer: row.peer },
        this.vault.open(bot.owner, row.pending),
        row.event,
      )
  }
  private async sendReply(token: string, bot: Bot, reply: string, mid?: string) {
    const peer = bot.peer
    if (!peer) return
    await this.api.send(
      token,
      peer,
      reply,
      bot.username,
      !!bot.peer && webOrigin().startsWith('https:') && process.env.MAX_MINI_ENABLED === 'true',
    )

    if (mid)
      await this.db.query(
        'UPDATE max_event SET pending=NULL WHERE connection=$1 AND event=$2 AND owner=$3',
        [bot.id, mid, bot.owner],
      )
  }
}
