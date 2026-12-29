import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { DataSource } from 'typeorm'
import { digest } from '../binding/token-vault'

// Only meeting and task controllers opt in. Profile, admin and bot management require normal JWT.
@Injectable()
export class WorkspaceGuard extends AuthGuard('jwt') {
  constructor(private db: DataSource) {
    super()
  }
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest()
    const authorization = req.headers.authorization || ''
    if (!authorization.startsWith('Bearer max_')) return super.canActivate(ctx)
    return this.validate(req, authorization)
  }
  private async validate(req: { user?: { id: number } }, authorization: string) {
    const [row] = await this.db.query(
      `SELECT s.owner FROM max_session s JOIN "user" u ON s.owner=u.id JOIN max_bot b ON (b.id,b.owner)=(s.connection,s.owner) AND b.health<>'revoked'
 WHERE s.digest=$1 AND s.expires>now() AND u."statusId"=1 AND u."deletedAt" IS NULL`,
      [digest(authorization.slice(7))],
    )
    if (!row) throw new UnauthorizedException()
    req.user = { id: row.owner }
    return true
  }
}
