import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { RequestWithUser } from '../utils/types/request-with-user.type'
import type { JwtPayloadType } from '../auth/strategies/types/jwt-payload.type'

export const Owner = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const req = context.switchToHttp().getRequest<RequestWithUser<JwtPayloadType>>()
  return Number(req.user.id)
})
