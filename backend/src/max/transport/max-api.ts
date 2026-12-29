import { Injectable } from '@nestjs/common'
import { requestMax } from './max-https'

export interface Update {
  update_type: string
  timestamp: number
  user?: { user_id: number }
  message?: {
    sender?: { user_id: number; is_bot: boolean }
    recipient: { chat_type: string; user_id?: number }
    body: { mid: string; text?: string }
  }
}
export class MaxError extends Error {
  constructor(readonly status: number) {
    super('MAX request failed')
  }
}
@Injectable()
export class MaxApi {
  private async call<T>(token: string, path: string, body?: object): Promise<T> {
    const res = await requestMax(path, token, body)
    if (res.status < 200 || res.status >= 300) throw new MaxError(res.status)
    return JSON.parse(res.text, (key, value, context?: { source?: string }) =>
      key === 'marker' && typeof value === 'number' ? (context?.source ?? String(value)) : value,
    )
  }
  me(token: string) {
    return this.call<{ user_id: number; username: string | null; is_bot: boolean }>(token, 'me')
  }
  updates(token: string, marker: string | null) {
    const params = new URLSearchParams({ timeout: '8', limit: '20' })
    if (marker) params.set('marker', marker)
    return this.call<{ marker: string | null; updates: Update[] }>(token, 'updates?' + params)
  }
  async send(token: string, peer: string, text: string, username: string, mini: boolean) {
    const buttons: Record<string, string>[][] = [
      [{ type: 'message', text: 'Обработать встречу' }],
      [{ type: 'message', text: 'Задать вопрос' }],
    ]
    if (mini && username)
      buttons.push([{ type: 'open_app', text: 'Встречи и задачи', web_app: username }])
    const chars = Array.from(text)
    for (let i = 0; i < chars.length; i += 3900) {
      const last = i + 3900 >= chars.length
      await this.call(token, 'messages?user_id=' + encodeURIComponent(peer), {
        text: chars.slice(i, i + 3900).join(''),
        notify: last,
        attachments: last ? [{ type: 'inline_keyboard', payload: { buttons } }] : [],
      })
    }
  }
}
