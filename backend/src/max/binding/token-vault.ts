import { createCipheriv, createDecipheriv, hkdfSync, randomBytes, createHash } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
export const digest = (text: string) => createHash('sha256').update(text).digest('hex')
@Injectable()
export class TokenVault {
  private readonly key: Buffer
  constructor(config: ConfigService) {
    const source =
      config.get<string>('MAX_ENCRYPTION_KEY') || config.getOrThrow<string>('auth.secret')
    this.key = Buffer.from(hkdfSync('sha256', source, 'next-step', 'max-bot/v1', 32))
  }
  seal(owner: number, token: string) {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', this.key, iv)
    cipher.setAAD(Buffer.from(String(owner)))
    const data = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()])
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64')
  }
  open(owner: number, value: string) {
    const data = Buffer.from(value, 'base64')
    const cipher = createDecipheriv('aes-256-gcm', this.key, data.subarray(0, 12))
    cipher.setAAD(Buffer.from(String(owner)))
    cipher.setAuthTag(data.subarray(12, 28))
    return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString()
  }
}
