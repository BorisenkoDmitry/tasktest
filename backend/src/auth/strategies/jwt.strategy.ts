import { ExtractJwt, Strategy } from 'passport-jwt'
import { Injectable, UnauthorizedException } from '@nestjs/common'
import { PassportStrategy } from '@nestjs/passport'
import { ConfigService } from '@nestjs/config'
import { SessionService } from '../../session/session.service'
import { StatusEnum } from '../../statuses/statuses.enum'
import { JwtPayloadType } from './types/jwt-payload.type'
import { AllConfigType } from '../../config/config.type'

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly sessions: SessionService,
    configService: ConfigService<AllConfigType>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.getOrThrow('auth.secret', { infer: true }),
      algorithms: ['HS256'],
    })
  }

  async validate(payload: JwtPayloadType): Promise<JwtPayloadType> {
    if (!payload.id || !payload.sessionId) throw new UnauthorizedException()
    const session = await this.sessions.findById(payload.sessionId)
    if (!session || session.user.id !== payload.id || session.user.status?.id !== StatusEnum.active)
      throw new UnauthorizedException()
    return { ...payload, role: session.user.role }
  }
}
