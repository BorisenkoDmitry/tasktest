import {
  Body,
  Controller,
  Patch,
  Param,
  ParseIntPipe,
  UseGuards,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'
import { Roles } from '../roles/roles.decorator'
import { RolesGuard } from '../roles/roles.guard'
import { RoleEnum } from '../roles/roles.enum'
import { StatusEnum } from '../statuses/statuses.enum'
import { SessionService } from '../session/session.service'
import { UsersService } from './users.service'
import { AccessDto } from './dto/access.dto'

@Controller({ path: 'users', version: '1' })
@Roles(RoleEnum.admin)
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class AccessController {
  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionService,
  ) {}

  @Patch(':id/access')
  async setAccess(@Param('id', ParseIntPipe) id: number, @Body() dto: AccessDto) {
    const user = await this.users.findById(id)
    if (!user) throw new NotFoundException()
    if (user.role?.id !== RoleEnum.user || user.status?.id === StatusEnum.inactive) {
      throw new ForbiddenException()
    }
    await this.users.update(id, { status: { id: dto.status } })
    if (dto.status === StatusEnum.blocked) await this.sessions.deleteByUserId({ userId: id })
    return { id, status: dto.status }
  }
}
