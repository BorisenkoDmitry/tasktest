import { Body, Controller, Post, Header, UnauthorizedException } from '@nestjs/common'
import { IsUUID, IsString, MaxLength } from 'class-validator'
import { DataSource } from 'typeorm'
import { randomBytes } from 'node:crypto'
import { TokenVault, digest } from '../binding/token-vault'
import { verifyLaunch } from './launch'
class LaunchDto {
  @IsUUID() connection: string
  @IsString() @MaxLength(8192) data: string
}
@Controller({ path: 'max/mini', version: '1' })
export class MiniController {
  constructor(
    private db: DataSource,
    private vault: TokenVault,
  ) {}
  @Post()
  @Header('Cache-Control', 'no-store')
  async launch(@Body() dto: LaunchDto) {
    const [bot] = await this.db.query(
      `SELECT b.owner,b.vault,b.peer FROM max_bot b JOIN "user" u ON u.id=b.owner WHERE b.id=$1 AND b.peer IS NOT NULL AND u."deletedAt" IS NULL AND u."statusId"=1 AND b.health<>'revoked'`,
      [dto.connection],
    )
    if (!bot) throw new UnauthorizedException()
    const launch = verifyLaunch(dto.data, this.vault.open(bot.owner, bot.vault), bot.peer)
    const session = 'max_' + randomBytes(32).toString('hex')
    await this.db.query('DELETE FROM max_session WHERE expires<now()')
    const rows = await this.db.query(
      `INSERT INTO max_session(owner,connection,launch,digest,expires)
 SELECT owner,id,$2,$3,now()+interval '30 minutes' FROM max_bot WHERE id=$1 AND peer=$4
 ON CONFLICT DO NOTHING RETURNING owner`,
      [dto.connection, launch, digest(session), bot.peer],
    )
    if (!rows.length) throw new UnauthorizedException()
    return { session }
  }
}
