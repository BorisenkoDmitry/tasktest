import { Injectable } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { MeetingsService } from '../../meetings/meetings.service'
import { BindingService, type Bot, webOrigin } from '../binding/binding.service'
import { QuestionsService, localDay } from '../mcp/questions.service'
import type { Update } from '../transport/max-api'

const menu = 'Выберите действие.'
const prompts = {
  meeting: 'Пришлите расшифровку одним текстовым сообщением.',
  question: 'Что вы хотите узнать о своих встречах или задачах?',
}
@Injectable()
export class DialogService {
  constructor(
    private db: DataSource,
    private binding: BindingService,
    private meetings: MeetingsService,
    private questions: QuestionsService,
  ) {}
  async handle(bot: Bot, event: Update) {
    if (event.update_type === 'bot_started') {
      if (String(event.user?.user_id) === bot.peer) return menu
      return
    }
    const msg = event.message
    if (
      event.update_type !== 'message_created' ||
      !msg ||
      msg.recipient.chat_type !== 'dialog' ||
      !msg.sender ||
      msg.sender.is_bot ||
      !msg.body?.mid
    )
      return
    const peer = String(msg.sender.user_id)
    if (!Number.isSafeInteger(msg.sender.user_id) || event.timestamp < bot.started.getTime() - 2000)
      return
    const text = msg.body.text?.trim() || ''
    if (!bot.peer) {
      if (await this.binding.bind(bot, peer, text)) return 'Аккаунт привязан. ' + menu
      return 'Пришлите одноразовый код из раздела «Интеграции» Next Step.'
    }
    if (peer !== bot.peer) return
    const mode =
      text === 'Обработать встречу' ? 'meeting' : text === 'Задать вопрос' ? 'question' : null
    const claim = await this.db.transaction(async (db) => {
      const [current] = await db.query(
        'SELECT mode FROM max_bot WHERE owner=$1 AND id=$2 AND peer=$3 FOR UPDATE',
        [bot.owner, bot.id, peer],
      )
      if (!current) return
      const rows = await db.query(
        `INSERT INTO max_event(owner,connection,event) VALUES($1,$2,$3)
 ON CONFLICT DO NOTHING RETURNING event`,
        [bot.owner, bot.id, msg.body.mid],
      )
      if (!rows.length) return
      const previous = current.mode as keyof typeof prompts | null
      const limit = previous === 'meeting' ? 50000 : 1500
      const invalid = !text || text.includes('\0') || text.length > limit
      const next = mode ?? (invalid ? previous : null)
      await db.query('UPDATE max_bot SET mode=$2 WHERE id=$1', [bot.id, next])
      if (mode) return { reply: prompts[mode] }
      if (!previous || text === '/start') return { reply: menu }
      if (invalid)
        return { reply: 'Нужен непустой текст до ' + limit + ' символов. ' + prompts[previous] }
      if (previous === 'question') return { question: true }
      const date = localDay(bot.zone, new Date(event.timestamp))
      const draft = await this.meetings.create(
        bot.owner,
        { transcript: text, meetingDate: date },
        db,
      )
      return { draft }
    })
    if (!claim) return
    if (claim.reply) return claim.reply
    if (claim.question) {
      try {
        return await this.questions.answer(bot.owner, text, bot.zone, new Date(event.timestamp))
      } catch {
        return 'Не удалось получить ответ. Выберите «Задать вопрос» и повторите запрос.'
      }
    }
    if (!claim.draft) return menu
    const { id, revision } = claim.draft
    const link = webOrigin() + '/meetings/' + id
    try {
      const { result } = await this.meetings.generate(bot.owner, id, revision)
      const tasks = result.tasks.map((t) => {
        const d = t.deadlineRange
        const dates = d
          ? [...new Set([d.startDate, d.endDate].filter(Boolean))].join(' – ')
          : t.deadline
        const times = d ? [...new Set([d.startTime, d.endTime].filter(Boolean))].join('–') : ''
        const when =
          d?.startTime && !d.endTime
            ? 'после ' + times
            : d?.endTime && !d.startTime
              ? 'до ' + times
              : times
        return ['• ' + t.text, t.assignee, dates, when || null].filter(Boolean).join(' · ')
      })
      return [result.summary, tasks.length ? 'Задачи' : 'Задач нет.', ...tasks, link].join('\n')
    } catch {
      return 'Расшифровка сохранена. Откройте черновик и повторите обработку. ' + link
    }
  }
}
